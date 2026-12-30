(() => {
  const preview = document.querySelector(".preview");
  const find = (selector) => preview.querySelector(selector);
  const steps = [...preview.querySelectorAll(".player__steps button")];
  const modes = [...preview.querySelectorAll("input[name=mode]")];
  const toggle = find(".player__toggle");
  const next = find(".phone__next");
  const retelling = find("#retelling");
  const model = find("#model");
  const original = find("#original");
  const revised = find("#revised");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const duration = [8500, 8500, 11500, 11000, 12000, 10000];

  // Each mock conversation pairs the Base answer with a configurable restatement.
  const conversations = [
    {
      topic: "work",
      question: "明天汇报，今晚只剩半小时，还要美化 PPT 吗？",
      base: "考虑到你明天就要汇报，时间比较紧张，建议综合考虑演练、内容优化和视觉效果。可以用 15 分钟试讲，10 分钟修改讲不顺的地方，5 分钟检查投影效果。没有必要重新设计整套 PPT。",
      rewrite(formal, detail) {
        const conclusion = formal ? "建议保留现有版式，优先完成一次计时演练。" : "今晚别换模板了。把这半小时留给试讲和修改。";
        const body = formal
          ? "前 15 分钟完整演练并标记停顿处。随后用 10 分钟调整相关页面的标题和图表。最后 5 分钟检查投影效果。"
          : "先花 15 分钟从头讲一遍，卡在哪页就记下来。再用 10 分钟改这几页，把最想让人记住的那句话写进标题。\n\n最后 5 分钟，站远一点看看图表上的数字能不能看清。";
        return [conclusion, body, detail ? "例如，把“本月进展”改成“交付时间从五天缩短到三天”。" : ""];
      }
    },
    {
      topic: "image",
      question: "这个鸟是戴胜么？",
      base: "是的，这应该是戴胜。戴胜有扇形的冠羽，羽端是黑色的，有细长且向下弯曲的喙，翅膀上还有黑白相间的条纹。",
      rewrite(formal, detail) {
        const conclusion = formal ? "图中鸟类的外形与戴胜相符。" : "是戴胜。";
        const body = detail
          ? "看头顶，橙棕色的冠羽像扇子一样展开，每根羽毛的末端都有一小块黑色。\n\n再看侧面，喙细长、略向下弯，收拢的翅膀上还有几道很宽的黑白横纹。"
          : "黑尖的冠羽、向下弯的长喙和黑白相间的翅膀都是识别它的线索。";
        return [conclusion, formal && detail ? "头顶冠羽呈橙棕色，展开后呈扇形，羽端为黑色。喙细长，略向下弯曲。双翼收拢时，仍可见宽阔的黑白相间横斑。" : body];
      }
    },
    {
      topic: "law",
      question: "解释一下新《公司法》第四十七条。新设有限公司章程规定三年缴足，能等到第五年吗？",
      base: "一般不行。新设有限责任公司的股东通常要在公司成立之日起五年内缴足认缴的出资，但也要按公司章程来。章程定了三年，就要在三年内缴清。如果有特别规定，还要看特别规定。",
      rewrite(formal, detail) {
        const conclusion = formal ? "股东应按章程规定在三年内缴足出资，不得自行延至第五年。" : "不能自己等到第五年再缴。章程定了三年，就得按三年缴清。";
        const body = formal
          ? "根据《公司法》第四十七条，新设有限责任公司的出资期限原则上最长为五年，自公司成立之日起计算。具体缴付期限由公司章程规定。法律、行政法规或国务院决定另有规定的，从其规定。"
          : "第四十七条把期限上限定在公司成立后五年，具体哪天缴要看章程。有特别规定的，按特别规定办。";
        return [conclusion, body, detail ? "本例中，三年期限在法定上限内，股东仍受该期限约束。" : ""];
      }
    },
    {
      topic: "law",
      question: "新《公司法》第四十八条允许股东用专利权出资吗？",
      base: "可以。知识产权属于可用来出资的非货币财产，前提是能用货币估价、能够依法转让，而且没有被法律、行政法规禁止。还有评估作价、核实财产和转让手续等要求。",
      rewrite(formal, detail) {
        const conclusion = formal ? "符合条件的专利权可以作价出资。" : "可以，前提是这项专利权符合出资条件。";
        const body = formal
          ? "依据《公司法》第四十八条，用于出资的专利权须能以货币估价、依法转让，且不属于法律、行政法规禁止出资的财产。出资时应评估作价、核实财产，不得高估或低估其价值。"
          : "按第四十八条，专利权要能估出价钱，也能依法转让，还得确认法律、行政法规没禁止用它出资。出资时要核实权利并如实估价。";
        return [conclusion, body, detail ? "依第四十九条，股东还应依法办理财产权转移手续。" : ""];
      }
    }
  ];

  let step = 0;
  let selectedScene = 2;
  let chosen = false;
  let playing = !motion.matches;
  let visible = false;
  let timer;
  let comparisonTimer;

  function recommend() {
    const text = retelling.value.trim();
    const result = text.search(/还.*伞|绕|两条街/);
    const cause = text.search(/借|下雨|下起|雨大|早上/);
    let recommendation = "natural";
    let description = "你用自己的话把故事串了起来。";
    if (!text) {
      description = "还没有复述。你也可以直接选择回答方式。";
      recommendation = "";
    } else if (/[“「『]|说[：:]/.test(text)) {
      description = "你让人物自己开口，像在现场听他们说话。";
    } else if (result >= 0 && (cause < 0 || result < cause)) {
      description = cause < 0 ? "你开头就点出了故事里的关键细节。" : "你先讲了还伞这件事，再补上借伞的缘由。";
      recommendation = "first";
    } else if (/早|先|起初/.test(text) && /晚|后来|然后|最后|再|接着/.test(text)) {
      description = "你按时间顺序展开，交代了事情的来龙去脉。";
      recommendation = "detail";
    } else if (/啦|嘛|呗|呀|呢|那会儿|大伙/.test(text)) {
      description = "你的用词很口语化，像在跟朋友聊天。";
    }
    find("#voice-description").textContent = description;
    modes.forEach((mode) => {
      mode.closest("label").classList.toggle("recommended", mode.value === recommendation);
    });
    if (!chosen) {
      find("[value=first]").checked = recommendation === "first";
      find(".modes select").value = recommendation === "detail" ? "all" : "image";
    }
  }

  function reply(showBase) {
    const scene = conversations[step - 2];
    const active = modes.filter((mode) => {
      const scope = mode.closest("div").querySelector("select");
      return mode.checked && (!scope || scope.value === "all" || scope.value === scene.topic);
    });
    const names = active.map((mode) => mode.nextElementSibling.textContent);
    find("#edit-modes").textContent = names.join(" · ") || "选择回答偏好";
    original.setAttribute("aria-pressed", showBase);
    revised.setAttribute("aria-pressed", !showBase);
    const wants = (key) => active.some((mode) => mode.value === key);
    const [conclusion, body, extra] = scene.rewrite(wants("formal"), wants("detail"));
    const reasoning = [body, extra].filter(Boolean).join("\n\n");
    const parts = wants("first") ? [conclusion, reasoning] : [reasoning, conclusion];
    const lead = wants("natural") ? "" : "关于这个问题，可以从以下几个方面来分析。\n\n";
    find("#answer").textContent = showBase ? scene.base : lead + parts.join("\n\n");
    if (!motion.matches) find("#answer").animate(
      [{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }],
      { duration: 300 }
    );
    find("#chat").scrollTop = 0;
  }

  function schedule() {
    clearTimeout(timer);
    clearTimeout(comparisonTimer);
    const running = playing && visible && !document.hidden;
    toggle.setAttribute("aria-label", playing ? "暂停演示" : "播放演示");
    toggle.classList.toggle("playing", playing);
    find("#answer").setAttribute("aria-live", running ? "off" : "polite");
    preview.classList.toggle("running", running);
    preview.style.setProperty("--duration", duration[step] + "ms");
    if (!running) return;
    if (step >= 2 && original.getAttribute("aria-pressed") === "true") {
      comparisonTimer = setTimeout(() => reply(false), 2600);
    }
    timer = setTimeout(advance, duration[step]);
  }

  function show(index) {
    step = index;
    steps.forEach((button, i) => {
      if (i === step) button.setAttribute("aria-current", "step");
      else button.removeAttribute("aria-current");
    });
    if (step === 0) {
      selectedScene = 2;
      model.value = "2";
    }
    const chat = step >= 2;
    find("#story").hidden = step !== 0;
    find("#preferences").hidden = step !== 1;
    find("#chat").hidden = !chat;
    model.hidden = step === 0;
    if (step > 0) recommend();
    if (chat) {
      selectedScene = step;
      model.value = String(Math.min(step, 4));
      const scene = conversations[step - 2];
      find("#chat-context").hidden = step !== 5;
      find("#bird").hidden = scene.topic !== "image";
      find("#law").hidden = scene.topic !== "law";
      find("#question span").textContent = scene.question;
      reply(playing);
    }
    next.textContent = ["查看推荐", "应用偏好，开始对话", "改用 Claude Base", "改用 Kimi Base", "看看模型升级后", "再讲一次"][step];
    next.disabled = !step && !retelling.value.trim();
    schedule();
  }

  function pause() {
    playing = false;
    schedule();
  }

  preview.addEventListener("focusin", (event) => {
    if (event.target !== toggle) pause();
  });
  find("#chat").addEventListener("wheel", pause, { passive: true });
  retelling.addEventListener("input", () => {
    pause();
    next.disabled = !retelling.value.trim();
  });
  find(".modes").addEventListener("change", (event) => {
    chosen = true;
    if (event.target.tagName === "SELECT") {
      event.target.closest("div").querySelector("input").checked = true;
    }
    pause();
  });
  model.addEventListener("change", () => {
    pause();
    selectedScene = Number(model.value);
    if (step >= 2) show(selectedScene);
  });
  find("#edit-modes").addEventListener("click", () => {
    playing = false;
    show(1);
    modes[0].focus();
  });
  [original, revised].forEach((button) => button.addEventListener("click", () => {
    pause();
    reply(button === original);
  }));
  steps.forEach((button, index) => button.addEventListener("click", () => {
    playing = false;
    show(index);
  }));
  function advance() {
    show(step === 1 ? selectedScene : (step + 1) % steps.length);
  }
  next.addEventListener("click", () => {
    playing = false;
    advance();
  });
  toggle.addEventListener("click", () => {
    playing = !playing;
    schedule();
  });
  motion.addEventListener("change", pause);
  document.addEventListener("visibilitychange", schedule);
  new IntersectionObserver(([entry]) => {
    visible = entry.intersectionRatio >= 0.5;
    schedule();
  }, { threshold: 0.5 }).observe(find(".phone"));
  show(0);
})();
