// Keep old deep links usable after moving the original experiments into the archive.
function revealExperiment() {
  const target = document.getElementById(location.hash.slice(1));
  if (!target) return;
  const closed = target.closest('details:not([open])');
  if (closed) {
    for (let panel = closed; panel; panel = panel.parentElement.closest('details')) {
      panel.open = true;
    }
    target.scrollIntoView();
  }
}
window.addEventListener('hashchange', revealExperiment);
revealExperiment();

const replay = document.querySelector('#replay');
const views = document.querySelector('#views');
const expand = document.querySelector('#expand');
const note = document.querySelector('#view-note');
const narrow = matchMedia('(max-width: 700px)');
const [stacked, wide] = [...replay.querySelectorAll('source')].map(source => source.src);
const poster = replay.poster;
const clips = {
  both: {label: 'Trial 42. Both capture times', caption: note.textContent},
  lift: {
    url: new URL('trial42-lift.mp4', wide).href,
    label: 'Trial 42. RGB-D at the end of the test lift',
    caption: 'At the test lift the jaws hid part of the object. The estimate was 16.54 mm off center and the retry missed.'
  },
  retract: {
    url: new URL('trial42-retract.mp4', wide).href,
    label: 'Trial 42. RGB-D after retraction',
    caption: 'After the jaws retracted, the estimate was 6.01 mm off center. The same retry placed the object in the tray.'
  }
};
let view = 'both';
const compareURL = () => narrow.matches ? stacked : wide;
const currentURL = () => clips[view].url || compareURL();

function labelView() {
  for (const button of views.querySelectorAll('button')) {
    button.setAttribute('aria-pressed', String(button.dataset.view === view));
  }
  replay.dataset.layout = view !== 'both' ? 'single' : narrow.matches ? 'stacked' : 'wide';
  replay.setAttribute('aria-label', clips[view].label);
  const order = narrow.matches ? 'Top · Test lift. Bottom · After retraction. ' : 'Left · Test lift. Right · After retraction. ';
  note.textContent = (view === 'both' ? order : '') + clips[view].caption;
  expand.href = currentURL();
  if (view === 'both') {
    replay.poster = narrow.matches ? new URL('trial42-stacked.jpg', wide).href : poster;
  } else {
    replay.removeAttribute('poster');
  }
}

// The four encodes contain the same 206 frames. Preserve the playhead when changing the layout.
function selectView(next) {
  if (view === next && expand.href === currentURL()) return;
  const at = replay.ended ? 0 : replay.currentTime;
  const rate = replay.playbackRate;
  const resume = !replay.paused && !replay.ended;
  view = next;
  labelView();
  replay.src = currentURL();
  replay.currentTime = at;
  replay.playbackRate = rate;
  if (resume) replay.play().catch(() => {});
}
views.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (button) selectView(button.dataset.view);
});
narrow.addEventListener('change', () => {
  if (view === 'both') selectView(view);
});
labelView();
views.hidden = false;

document.querySelectorAll('.watch').forEach(link => {
  link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    selectView('both');
    replay.play().catch(() => replay.focus({preventScroll: true}));
  });
});
expand.addEventListener('click', event => {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  if (replay.requestFullscreen && document.fullscreenEnabled) {
    event.preventDefault();
    replay.requestFullscreen().catch(() => location.assign(expand.href));
  } else if (replay.webkitEnterFullscreen && replay.readyState > 0) {
    event.preventDefault();
    replay.webkitEnterFullscreen();
  }
});
