const REPOSITORY = 'zhikangSu/DeepRead';
const RELEASE_API = `https://api.github.com/repos/${REPOSITORY}/releases?per_page=30`;
const RELEASE_PAGE = `https://github.com/${REPOSITORY}/releases`;
const downloadPatterns = {
  mac: (name) => /arm64\.dmg$/i.test(name),
  'linux-deb': (name) => /_amd64\.deb$/i.test(name),
  'linux-appimage': (name) => /\.AppImage$/i.test(name),
  windows: (name) => /-windows-x64\.exe$/i.test(name),
};

function platformAsset(releases, kind) {
  const matcher = downloadPatterns[kind];
  if (!matcher) return null;
  for (const release of releases) {
    const asset = (Array.isArray(release.assets) ? release.assets : []).find((item) => matcher(item.name || ''));
    if (asset?.browser_download_url) return { release, asset };
  }
  return null;
}

async function hydrateLatestRelease() {
  try {
    const response = await fetch(RELEASE_API, { headers: { Accept: 'application/vnd.github+json' } });
    if (!response.ok) throw new Error(`GitHub ${response.status}`);
    const payload = await response.json();
    if (!Array.isArray(payload)) throw new Error('Invalid release feed');
    const releases = payload.filter((release) => !release.draft && !release.prerelease);
    const latest = releases[0];
    if (!latest) return;
    document.querySelectorAll('[data-release-label]').forEach((element) => {
      element.textContent = latest.tag_name || '最新版本';
    });
    document.querySelectorAll('[data-release-page]').forEach((link) => {
      link.href = latest.html_url || RELEASE_PAGE;
    });
    document.querySelectorAll('[data-download]').forEach((link) => {
      const found = platformAsset(releases, link.dataset.download);
      // Platform-only releases must not redirect Linux/Windows users to a Mac-only release.
      if (found) link.href = found.asset.browser_download_url;
    });
    document.querySelectorAll('[data-platform-version]').forEach((element) => {
      const found = platformAsset(releases, element.dataset.platformVersion);
      if (found) element.textContent = found.release.tag_name;
    });
  } catch {
    // Keep concrete per-platform fallback links when GitHub is unavailable or rate-limited.
  }
}

document.querySelectorAll('[data-year]').forEach((element) => {
  element.textContent = String(new Date().getFullYear());
});
hydrateLatestRelease();
