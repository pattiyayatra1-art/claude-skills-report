// Locate the pptx skill's apply_theme.js on this machine (its folder changes per session/install).
// Order: env APPLY_THEME → common Claude skill roots (searched a few levels deep). Returns the applyTheme function.
const fs = require('fs'), path = require('path'), os = require('os');
function findApplyTheme() {
  if (process.env.APPLY_THEME && fs.existsSync(process.env.APPLY_THEME)) return process.env.APPLY_THEME;
  const roots = [
    path.join(os.homedir(), '.claude'),
    process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, 'Claude-Data'),
    process.env.APPDATA && path.join(process.env.APPDATA, 'Claude'),
    path.join(os.homedir(), 'Library', 'Application Support', 'Claude')
  ].filter(Boolean);
  const hit = [];
  const walk = (d, depth) => {
    if (depth > 9 || hit.length) return;
    let ents; try { ents = fs.readdirSync(d, { withFileTypes: true }); } catch (e) { return; }
    for (const e of ents) {
      const p = path.join(d, e.name);
      if (e.isFile() && e.name === 'apply_theme.js' && /pptx[\\/]scripts$/.test(d)) { hit.push(p); return; }
      if (e.isDirectory() && !/^(node_modules|\.git|Cache|cache|logs|tool-results|projects)$/.test(e.name)) walk(p, depth + 1);
    }
  };
  for (const r of roots) { walk(r, 0); if (hit.length) break; }
  return hit[0] || null;
}
module.exports = () => {
  const p = findApplyTheme();
  if (!p) throw new Error('apply_theme.js (pptx skill) not found. Set env APPLY_THEME=<path to skills/pptx/scripts/apply_theme.js>');
  return require(p).applyTheme;
};
if (require.main === module) console.log(findApplyTheme() || 'NOT FOUND');
