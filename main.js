/* 元系 OriginLink — 唯一的轻量动效：
   工作流区细线随当前步骤推进高亮。其余页面保持静态。 */
(function () {
  var flow = document.querySelector('[data-flow]');
  if (!flow) return;

  var steps = Array.prototype.slice.call(flow.querySelectorAll('.flow-step'));
  var progress = flow.querySelector('[data-progress]');
  if (!steps.length || !progress) return;

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var vertical = window.matchMedia('(max-width: 720px)');
  var current = 0;
  var timer = null;
  var hovered = false;
  var INTERVAL = 3200;

  function paint(index) {
    steps.forEach(function (step, i) {
      step.classList.toggle('is-active', i === index);
    });
    var ratio = (index + 0.5) / steps.length;
    var value = (ratio * 100).toFixed(3) + '%';
    if (vertical.matches) {
      progress.style.height = value;
    } else {
      progress.style.width = value;
    }
    current = index;
  }

  function stop() {
    if (timer) { clearInterval(timer); timer = null; }
  }

  function start() {
    stop();
    if (reduce.matches) return;
    if (current >= steps.length - 1) return;
    timer = setInterval(function () {
      if (hovered) return;
      if (current >= steps.length - 1) { stop(); return; }
      paint(current + 1);
    }, INTERVAL);
  }

  // 首屏不播放，滚动到工作流区再开始
  if ('IntersectionObserver' in window) {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { start(); }
        else { stop(); }
      });
    }, { threshold: 0.35 });
    observer.observe(flow);
  } else {
    start();
  }

  // 悬停 / 聚焦某一步时手动查看，不额外增加动效类型
  steps.forEach(function (step, i) {
    step.addEventListener('mouseenter', function () { hovered = true; paint(i); });
    step.addEventListener('mouseleave', function () { hovered = false; });
  });

  reduce.addEventListener('change', function () {
    if (reduce.matches) {
      stop();
      steps.forEach(function (step) { step.classList.add('is-active'); });
      progress.style.width = '100%';
      progress.style.height = '100%';
    } else {
      paint(0);
      start();
    }
  });

  vertical.addEventListener('change', function () { paint(current); });

  paint(0);
})();
