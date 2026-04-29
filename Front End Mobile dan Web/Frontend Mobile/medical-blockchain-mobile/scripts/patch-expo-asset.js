/**
 * patch-expo-asset.js
 * Fix: TypeError: Cannot assign to property 'protocol' which has only a getter
 */

const fs = require('fs');
const path = require('path');

function patchFile(filePath, patches) {
  if (!fs.existsSync(filePath)) {
    console.log(`⏭  Skip (tidak ditemukan): ${filePath}`);
    return;
  }

  let content = fs.readFileSync(filePath, 'utf8');
  let changed = false;

  patches.forEach(({ search, replace, description }) => {
    if (content.includes(replace)) {
      console.log(`✅ Sudah di-patch: ${description}`);
      return;
    }
    if (!content.includes(search)) {
      console.log(`⚠️  Pattern tidak ditemukan: ${description}`);
      return;
    }
    content = content.replace(new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'), replace);
    changed = true;
    console.log(`🔧 Patch berhasil: ${description}`);
  });

  if (changed) {
    fs.writeFileSync(filePath, content, 'utf8');
  }
}

// Patch 1: expo-constants - getManifestBaseUrl
patchFile(
  path.join(__dirname, '../node_modules/expo-constants/build/Constants.js'),
  [
    {
      search: `manifestBaseUrl.protocol = 'https:';`,
      replace: `try { manifestBaseUrl.protocol = 'https:'; } catch(e) {}`,
      description: 'expo-constants protocol assignment',
    },
  ]
);

// Patch 2: expo-constants/src jika ada
patchFile(
  path.join(__dirname, '../node_modules/expo-constants/src/Constants.ts'),
  [
    {
      search: `manifestBaseUrl.protocol = 'https:';`,
      replace: `try { manifestBaseUrl.protocol = 'https:'; } catch(e) {}`,
      description: 'expo-constants src protocol assignment',
    },
  ]
);

// Patch 3: ExpoConstants - build lain
const constantsBuildDir = path.join(__dirname, '../node_modules/expo-constants/build');
if (fs.existsSync(constantsBuildDir)) {
  fs.readdirSync(constantsBuildDir).forEach(file => {
    if (file.endsWith('.js')) {
      patchFile(
        path.join(constantsBuildDir, file),
        [
          {
            search: `manifestBaseUrl.protocol = 'https:';`,
            replace: `try { manifestBaseUrl.protocol = 'https:'; } catch(e) {}`,
            description: `expo-constants/build/${file}`,
          },
        ]
      );
    }
  });
}

console.log('\n✅ Patch selesai!');