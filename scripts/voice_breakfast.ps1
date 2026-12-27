# From game/. Render the same US English voice as the first story, fully offline.
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Speech
$destination = New-Item -ItemType Directory -Force -Path 'public/assets/breakfast'
$phrases = @{
    'cup' = 'Cup.'
    'milk' = 'Milk.'
    'find-cup' = 'Find the cup.'
    'pour' = 'Pour the milk.'
    'find-milk' = 'Find the milk.'
    'thanks' = 'Thank you! Yum, yum!'
}
foreach ($crop in @('carrot','cucumber','cabbage','tomato','melon','pumpkin')) {
    $article = if ($crop -in @('carrot','cucumber')) {'a'} else {'the'}
    $phrases[$crop] = "$crop."
    $phrases["find-$crop"] = "Find $article $crop."
    $phrases["share-$crop"] = "Share $article $crop."
}
$voice = [System.Speech.Synthesis.SpeechSynthesizer]::new()
try {
    $voice.SelectVoice('Microsoft Zira Desktop')
    $voice.Rate = -2
    foreach ($line in $phrases.GetEnumerator()) {
        $path = Join-Path $destination.FullName ($line.Key + '.wav')
        $voice.SetOutputToWaveFile($path)
        $voice.Speak($line.Value)
        $voice.SetOutputToNull()
        if ((Get-Item -LiteralPath $path).Length -lt 5000) {throw "Silent clip $path"}
    }
    Write-Output "Rendered $($phrases.Count) English clips."
} finally {
    $voice.Dispose()
}
