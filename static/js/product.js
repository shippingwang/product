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

  var SAMPLE = {
    epi:
      "先分清目标和约束，再决定哪些步骤能删。\n\n" +
      "先写清必须达成的结果；现有方案只留直接服务目标的部分；用一次小试验验证，再决定要不要加回被砍掉的环节。\n\n" +
      "补充预算、时限和失败代价后，可以给出更可执行的路径。",
    ne:
      "先定目标，再砍多余步骤。\n\n" +
      "1. 写下你必须达成的结果，以及不能突破的约束。\n" +
      "2. 现有方案只保留直接服务目标的部分，其余先拿掉。\n" +
      "3. 用一次小范围试验验证，再决定要不要加回被砍掉的环节。\n\n" +
      "若你补充预算、时限和失败代价，我可以按约束给出一版可执行路径。",
    da:
      "目标 + 约束 → 最小可行步骤。\n\n" +
      "- 只保留直接服务目标的动作\n" +
      "- 一次试验验证，再扩\n" +
      "- 缺预算 / 时限 / 失败代价就先补这三项\n\n" +
      "其余背景说明删掉。",
  };

  var input = document.getElementById("base-input");
  var output = document.getElementById("pro-output");
  var outMsg = document.getElementById("out-msg");
  var outTier = document.getElementById("out-tier");
  var btn = document.getElementById("run-demo");
  var meta = document.getElementById("demo-meta");
  var tierBtns = Array.prototype.slice.call(document.querySelectorAll(".tier"));
  var currentTier = "ne";

  if (!input || !output || !btn) return;

  function countChars(text) {
    return Array.from(text || "").length;
  }

  function setTier(tier) {
    currentTier = tier;
    tierBtns.forEach(function (el) {
      var on = el.getAttribute("data-tier") === tier;
      el.classList.toggle("is-on", on);
      el.setAttribute("aria-checked", on ? "true" : "false");
    });
    if (outTier) outTier.textContent = tier.toUpperCase();
  }

  tierBtns.forEach(function (el) {
    el.addEventListener("click", function () {
      setTier(el.getAttribute("data-tier") || "ne");
    });
  });

  function polish(text, tier) {
    var raw = (text || "").trim();
    if (!raw) return "请先粘贴 Base 回答。";

    if (raw.indexOf("当然可以帮你分析一下这个问题") === 0) {
      return SAMPLE[tier] || SAMPLE.ne;
    }

    var cleaned = raw
      .replace(/\r/g, "")
      .replace(/当然可以[，,]?/g, "")
      .replace(/首先[，,]?/g, "")
      .replace(/具体来说[，,]?/g, "")
      .replace(/总的来说[，,]?/g, "")
      .replace(/与此同时[，,]?/g, "")
      .replace(/一般来说[，,]?/g, "")
      .replace(/如果你愿意[^\n。]*[。]?/g, "")
      .replace(/\s{2,}/g, " ")
      .trim();

    var limit = tier === "da" ? 220 : tier === "epi" ? 520 : 360;
    if (cleaned.length > limit) {
      cleaned = cleaned.slice(0, limit).replace(/\s+\S*$/, "") + "…";
    }
    return cleaned || SAMPLE[tier] || SAMPLE.ne;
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
      window.setTimeout(tick, 7 + Math.random() * 9);
    }
    tick();
  }

  btn.addEventListener("click", function () {
    var base = input.value || "";
    var pro = polish(base, currentTier);
    var before = countChars(base);
    var after = countChars(pro);
    var saved = before > 0 ? Math.max(0, Math.round((1 - after / before) * 100)) : 0;

    if (outMsg) {
      outMsg.hidden = false;
      outMsg.classList.remove("is-empty");
    }
    if (outTier) outTier.textContent = currentTier.toUpperCase();

    btn.disabled = true;
    if (meta) meta.textContent = currentTier.toUpperCase() + " · generating…";
    typewrite(pro, function () {
      btn.disabled = false;
      if (meta) {
        meta.textContent =
          "BASE " +
          before +
          " → " +
          currentTier.toUpperCase() +
          " " +
          after +
          " · −" +
          saved +
          "% · demo";
      }
      if (outMsg) {
        outMsg.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    });
  });
})();
