const fs = require('fs');

const files = ['scripts/admin-ui.html', 'public/adminsalto/index.html'];

files.forEach(filePath => {
  let content = fs.readFileSync(filePath, 'utf8');

  // 1. Add topTabSelfStudioBtn in .tabs-wrapper right after topTabIndoorBtn
  const targetIndoorBtn = `<button class="tab-btn" id="topTabIndoorBtn" onclick="switchTab('tab-indoor', this)">\n        📸 Seluruh Paket Studio <span class="tab-badge" id="indoorCountBadge">0</span>\n      </button>`;
  const targetIndoorBtnCrlf = `<button class="tab-btn" id="topTabIndoorBtn" onclick="switchTab('tab-indoor', this)">\r\n        📸 Seluruh Paket Studio <span class="tab-badge" id="indoorCountBadge">0</span>\r\n      </button>`;

  const newSelfBtn = `\n      <button class="tab-btn" id="topTabSelfStudioBtn" onclick="openSelfStudioPackagesTab(this)" style="background: rgba(126, 34, 206, 0.08); color: #7E22CE; border: 1px solid rgba(126, 34, 206, 0.25);">\n        ✨ Paket Self Studio <span class="tab-badge" id="selfCountTopBadge" style="background: #7E22CE; color: #FFFFFF;">6</span>\n      </button>`;
  const newSelfBtnCrlf = `\r\n      <button class="tab-btn" id="topTabSelfStudioBtn" onclick="openSelfStudioPackagesTab(this)" style="background: rgba(126, 34, 206, 0.08); color: #7E22CE; border: 1px solid rgba(126, 34, 206, 0.25);">\r\n        ✨ Paket Self Studio <span class="tab-badge" id="selfCountTopBadge" style="background: #7E22CE; color: #FFFFFF;">6</span>\r\n      </button>`;

  if (content.includes('id="topTabSelfStudioBtn"')) {
    console.log(filePath + ': topTabSelfStudioBtn already present');
  } else if (content.includes(targetIndoorBtnCrlf)) {
    content = content.replace(targetIndoorBtnCrlf, targetIndoorBtnCrlf + newSelfBtnCrlf);
    console.log(filePath + ': Added topTabSelfStudioBtn (CRLF)');
  } else if (content.includes(targetIndoorBtn)) {
    content = content.replace(targetIndoorBtn, targetIndoorBtn + newSelfBtn);
    console.log(filePath + ': Added topTabSelfStudioBtn (LF)');
  } else {
    console.warn(filePath + ': Could not find targetIndoorBtn');
  }

  // 2. Add cross-link banner in tab-photostrip
  const photoStripHeader = `<div id="indoorSubPanelPhotoStrip" style="display: block;">\r\n          <div\r\n            style="background: #FAF8F5; border: 1px solid var(--border); border-radius: 16px; padding: 1.5rem; display: flex; flex-direction: column; gap: 1.5rem;">`;
  const photoStripHeaderLf = `<div id="indoorSubPanelPhotoStrip" style="display: block;">\n          <div\n            style="background: #FAF8F5; border: 1px solid var(--border); border-radius: 16px; padding: 1.5rem; display: flex; flex-direction: column; gap: 1.5rem;">`;

  const crossLinkBanner = `\n            <!-- BANNER PINTAS KE DAFTAR HARGA PAKET SELF STUDIO -->\n            <div style="background: linear-gradient(135deg, #FAF5FF, #F3E8FF); border: 1.5px solid #C084FC; border-radius: 14px; padding: 1rem 1.25rem; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.85rem; margin-bottom: 0.25rem; box-shadow: 0 4px 14px rgba(168,85,247,0.08);">\n              <div>\n                <div style="font-size: 0.95rem; font-weight: 800; color: #581C87; display: flex; align-items: center; gap: 0.45rem;">\n                  <span>📸</span>\n                  <span>Daftar Harga & Rincian Paket Self Studio (Spesial Narsis, Normal Narsis, Spotlight)</span>\n                  <span style="font-size: 0.7rem; font-weight: 800; padding: 2px 8px; border-radius: 999px; background: #E9D5FF; color: #6B21A8; border: 1px solid #D8B4FE;">6 Paket Aktif</span>\n                </div>\n                <p style="font-size: 0.78rem; color: #6B21A8; margin: 0.25rem 0 0 0;">\n                  Ingin mengubah nama paket, harga sesi (55K - 115K), foto carousel sampel atas, atau fasilitas paket Self Studio?\n                </p>\n              </div>\n              <button type="button" class="btn btn-save-local" onclick="openSelfStudioPackagesTab()" style="background: #7E22CE; color: #FFF; font-weight: 700; border-radius: 8px; font-size: 0.82rem; padding: 0.5rem 1.1rem; display: inline-flex; align-items: center; gap: 0.4rem; box-shadow: 0 2px 8px rgba(126,34,206,0.25); cursor: pointer;">\n                📦 Buka &amp; Edit Paket Self Studio (6) ➔\n              </button>\n            </div>\n`;

  const crossLinkBannerCrlf = crossLinkBanner.replace(/\n/g, '\r\n');

  if (content.includes('BANNER PINTAS KE DAFTAR HARGA PAKET SELF STUDIO')) {
    console.log(filePath + ': crossLinkBanner already present');
  } else if (content.includes(photoStripHeader)) {
    content = content.replace(photoStripHeader, photoStripHeader + crossLinkBannerCrlf);
    console.log(filePath + ': Added crossLinkBanner (CRLF)');
  } else if (content.includes(photoStripHeaderLf)) {
    content = content.replace(photoStripHeaderLf, photoStripHeaderLf + crossLinkBanner);
    console.log(filePath + ': Added crossLinkBanner (LF)');
  } else {
    console.warn(filePath + ': Could not find photoStripHeader');
  }

  // 3. Enhance banner inside renderIndoorPackages when currentPkgCategoryFilter === 'self-studio'
  const oldBannerPattern = /if\s*\(currentPkgCategoryFilter\s*===\s*'self-studio'\)\s*\{[\s\S]*?container\.appendChild\(gridBanner\);\s*\}/;
  const newBanner = `if (currentPkgCategoryFilter === 'self-studio') {
        const gridBanner = document.createElement('div');
        gridBanner.style = "grid-column: 1 / -1; background: linear-gradient(135deg, #FDFBF7, #FAF5FF); border: 1.5px solid #C084FC; border-radius: 14px; padding: 1.15rem 1.4rem; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem; box-shadow: 0 4px 15px rgba(168,85,247,0.06); margin-bottom: 0.5rem;";
        gridBanner.innerHTML = \`
          <div>
            <div style="font-size: 0.98rem; font-weight: 800; color: #581C87; display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap;">
              <span style="font-size: 1.3rem;">✨</span>
              <span>Panel Pengaturan Paket Self Studio (Pricelist SelfStudio Web)</span>
              <span style="font-size: 0.72rem; font-weight: 800; padding: 2px 10px; border-radius: 999px; background: #DCFCE7; color: #166534; border: 1px solid #86EFAC;">✅ TERHUBUNG LANGSUNG KE WEB</span>
            </div>
            <p style="font-size: 0.8rem; color: #6B21A8; margin: 0.35rem 0 0 0; line-height: 1.45;">
              Seluruh data di bawah ini (Nama Paket, Harga 55K-115K, Harga Coret, Subtitle Kategori, Badge, Foto Preview 1 &amp; 2 untuk Carousel Atas, Durasi, dan Fasilitas) <strong>langsung terhubung 100%</strong> ke tampilan web Pricelist Self Studio dan kalkulator reservasi pelanggan.
            </p>
          </div>
          <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
            <button type="button" class="btn btn-add" style="font-size: 0.82rem; padding: 0.5rem 1rem; background: #7E22CE; border-color: #6B21A8; color: #FFF; font-weight: 700; cursor: pointer;" onclick="openAddSelfStudioPackageModal()">
              ➕ Tambah Paket Self Studio
            </button>
            <button type="button" class="btn" style="font-size: 0.82rem; padding: 0.5rem 1rem; background: #FFFFFF; border: 1.5px solid #C084FC; color: #7E22CE; font-weight: 700; cursor: pointer; border-radius: 8px;" onclick="openPrintLayoutsManagerTab()">
              🎨 Desain Grid Cetak ➔
            </button>
            <button type="button" class="btn" style="font-size: 0.82rem; padding: 0.5rem 1rem; background: #FFFFFF; border: 1.5px solid #C084FC; color: #7E22CE; font-weight: 700; cursor: pointer; border-radius: 8px;" onclick="openSelfStudioAddonsManager()">
              ⭐ Add-On Khusus ➔
            </button>
          </div>
        \`;
        container.appendChild(gridBanner);
      }`;

  if (oldBannerPattern.test(content)) {
    content = content.replace(oldBannerPattern, newBanner);
    console.log(filePath + ': Enhanced self-studio banner in renderIndoorPackages');
  }

  // Also update selfCountTopBadge inside updateCount
  const countPattern = /updateCount\('catCountSelf',\s*pkgs\.filter\([^)]*\)\.length\);/;
  if (countPattern.test(content)) {
    content = content.replace(countPattern, `updateCount('catCountSelf', pkgs.filter(p => p.category === 'self-studio').length);\n      const selfCountTop = document.getElementById('selfCountTopBadge');\n      if (selfCountTop) selfCountTop.textContent = pkgs.filter(p => p.category === 'self-studio').length;`);
    console.log(filePath + ': Updated selfCountTopBadge updater');
  }

  // 4. Add JavaScript helper functions: openSelfStudioPackagesTab, openAddSelfStudioPackageModal, openSelfStudioAddonsManager
  const jsAnchor = `window.switchTab = switchTab;`;
  const newJsFunctions = `function openSelfStudioPackagesTab(btn) {
      switchTab('tab-indoor', btn || document.getElementById('topTabSelfStudioBtn'));
      switchIndoorSubView('packages', document.getElementById('indoorSubBtnPackages'));
      currentPkgCategoryFilter = 'self-studio';
      const filterGroup = document.querySelector('#tab-indoor .filter-group');
      if (filterGroup) {
        filterGroup.querySelectorAll('.pill-btn').forEach(b => {
          b.classList.remove('active');
          if (b.getAttribute('onclick') && b.getAttribute('onclick').includes("'self-studio'")) {
            b.classList.add('active');
          }
        });
      }
      renderIndoorPackages();
      setTimeout(() => {
        const grid = document.getElementById('indoorPackagesGrid');
        if (grid) grid.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
    }

    function openAddSelfStudioPackageModal() {
      openAddIndoorPackageModal();
      setTimeout(() => {
        const catSelect = document.getElementById('indoorCategoryInput');
        if (catSelect) {
          catSelect.value = 'self-studio';
          handlePkgCategoryChange('self-studio');
        }
        const subtitleInput = document.getElementById('indoorSubtitleInput');
        if (subtitleInput && !subtitleInput.value) {
          subtitleInput.value = 'Kategori Normal';
        }
        const badgeInput = document.getElementById('indoorBadgeInput');
        if (badgeInput && !badgeInput.value) {
          badgeInput.value = 'Free Print';
        }
      }, 60);
    }

    function openSelfStudioAddonsManager(pkgId) {
      switchTab('tab-addons', document.querySelector('.tab-btn[onclick*="tab-addons"]'));
      setTimeout(() => {
        const select = document.getElementById('quickPackageAddonSelect');
        if (select) {
          if (pkgId && select.querySelector(\`option[value="\${pkgId}"]\`)) {
            select.value = pkgId;
          } else {
            const firstSelf = Array.from(select.options).find(o => o.textContent.includes('Self Studio'));
            if (firstSelf) select.value = firstSelf.value;
          }
          handleQuickPackageChange(select.value);
        }
      }, 100);
    }

    window.openSelfStudioPackagesTab = openSelfStudioPackagesTab;
    window.openAddSelfStudioPackageModal = openAddSelfStudioPackageModal;
    window.openSelfStudioAddonsManager = openSelfStudioAddonsManager;
    window.switchTab = switchTab;`;

  if (content.includes('function openSelfStudioPackagesTab')) {
    console.log(filePath + ': openSelfStudioPackagesTab already defined');
  } else if (content.includes(jsAnchor)) {
    content = content.replace(jsAnchor, newJsFunctions);
    console.log(filePath + ': Added Self Studio helper functions');
  } else {
    console.warn(filePath + ': Could not find jsAnchor');
  }

  fs.writeFileSync(filePath, content, 'utf8');
});
