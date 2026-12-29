import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
test('native wrapper packages local Vite assets and has no default microphone permission or remote server',()=>{
 const config=JSON.parse(fs.readFileSync('capacitor.config.json','utf8'));
 assert.equal(config.appId,'io.github.serg9535.redbok');assert.equal(config.webDir,'dist');assert.equal(config.server,undefined);
 const pkg=JSON.parse(fs.readFileSync('package.json','utf8'));
 assert.equal(pkg.dependencies['@capacitor/core'],pkg.dependencies['@capacitor/android']);
 assert.equal(pkg.devDependencies['@capacitor/cli'],pkg.dependencies['@capacitor/core']);
 const manifest=fs.readFileSync('android/app/src/main/AndroidManifest.xml','utf8');
 assert.ok(manifest.includes('android:allowBackup="false"'));assert.ok(!manifest.includes('android.permission.RECORD_AUDIO'));
 assert.ok(manifest.includes('android:usesCleartextTraffic="false"'));
 const ignore=fs.readFileSync('android/.gitignore','utf8');for(const entry of ['*.apk','*.jks','*.keystore','local.properties','app/src/main/assets/public'])assert.ok(ignore.includes(entry));
});
