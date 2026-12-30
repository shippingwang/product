(function () {
  "use strict";

  document.querySelectorAll(".nav-book").forEach(function (el) {
    var trigger = el.querySelector(".nav-book__trigger");
    if (!trigger) return;
    trigger.addEventListener("click", function (e) {
      if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
      e.preventDefault();
      var open = el.classList.toggle("is-open");
      trigger.setAttribute("aria-expanded", open ? "true" : "false");
    });
  });
  document.addEventListener("click", function (e) {
    document.querySelectorAll(".nav-book.is-open").forEach(function (el) {
      if (!el.contains(e.target)) el.classList.remove("is-open");
    });
  });

  var SAMPLE_PRO =
    "先定目标，再砍多余步骤。\n\n" +
    "1. 写下你必须达成的结果，以及不能突破的约束。\n" +
    "2. 现有方案只保留直接服务目标的部分，其余先拿掉。\n" +
    "3. 用一次小范围试验验证，再决定要不要加回被砍掉的环节。\n\n" +
    "若你补充预算、时限和失败代价，我可以按约束给出一版可执行路径。";

  var input = document.getElementById("base-input");
  var output = document.getElementById("pro-output");
  var btn = document.getElementById("run-demo");
  var meta = document.getElementById("demo-meta");
  if (!input || !output || !btn) return;

  function countChars(text) {
    return Array.from(text || "").length;
  }

  function polish(text) {
    var raw = (text || "").trim();
    if (!raw) return "请先粘贴 Base 回答。";

    /* 示例输入走固定 Pro 输出，保证演示口径稳定 */
    if (raw.indexOf("当然可以帮你分析一下这个问题") === 0) {
      return SAMPLE_PRO;
    }

    var lines = raw
      .replace(/\r/g, "")
      .split(/\n+/)
      .map(function (line) {
        return line
          .replace(/当然可以[，,]?/g, "")
          .replace(/首先[，,]?/g, "")
          .replace(/具体来说[，,]?/g, "")
          .replace(/总的来说[，,]?/g, "")
          .replace(/与此同时[，,]?/g, "")
          .replace(/一般来说[，,]?/g, "")
          .replace(/如果你愿意[^\n。]*[。]?/g, "")
          .replace(/\s{2,}/g, " ")
          .trim();
      })
      .filter(Boolean);

    var compact = lines.join("\n\n");
    if (compact.length > 420) {
      compact = compact.slice(0, 420).replace(/\s+\S*$/, "") + "…";
    }
    return compact || SAMPLE_PRO;
  }

  function typewrite(text, done) {
    output.textContent = "";
    var i = 0;
    var chars = Array.from(text);
    function tick() {
      if (i >= chars.length) {
        if (done) done();
        return;
      }
      output.textContent += chars[i];
      i += 1;
      window.setTimeout(tick, 8 + Math.random() * 10);
    }
    tick();
  }

  btn.addEventListener("click", function () {
    var base = input.value || "";
    var pro = polish(base);
    var before = countChars(base);
    var after = countChars(pro);
    var saved = before > 0 ? Math.max(0, Math.round((1 - after / before) * 100)) : 0;

    btn.disabled = true;
    if (meta) meta.textContent = "生成中…";
    typewrite(pro, function () {
      btn.disabled = false;
      if (meta) {
        meta.textContent =
          "Base " + before + " 字 → Pro " + after + " 字 · 约压缩 " + saved + "% · demo";
      }
    });
  });
})();
