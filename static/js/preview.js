(() => {
  const preview = document.querySelector(".preview");
  const find = (selector) => preview.querySelector(selector);
  const steps = [...preview.querySelectorAll(".player__steps button")];
  const modes = [...preview.querySelectorAll("input[name=mode]")];
  const toggle = find(".player__toggle");
  const next = find(".phone__next");
  const retelling = find("#retelling");
  const enabled = find("[role=switch]");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const duration = [8500, 6500, 5500, 5500, 5500];

  // Each scene has one default reply and one example per preference.
  const conversations = [
    {
      question: "明天要汇报，今晚还要美化 PPT 吗？",
      base: "这取决于你的时间安排、汇报对象以及目前 PPT 的完成度。可以从内容、视觉效果和演讲准备等方面综合考虑。",
      replies: [
        "先完整地讲一遍。今晚最值得改的，是你讲不顺的地方。",
        "先别跟字体较劲啦。你站起来讲一遍，哪儿卡壳了，咱们就改哪儿。",
        "1. 计时讲一遍。\n2. 把卡壳的几页改顺。\n3. 还有时间，再统一字号和配色。"
      ]
    },
    {
      question: "周末只有一天，去两个城市玩怎么样？",
      base: "一天游览两个城市是可行的，但需要考虑两地的距离、交通方式、景点开放时间以及个人的旅行偏好。",
      replies: [
        "挑一个城市就好。只有一天，来回赶路会挤掉不少游玩的时间。",
        "我会挑一个，慢悠悠地逛。好不容易放天假，干嘛把自己搞得像赶场子一样。",
        "1. 先算往返要花多久。\n2. 每座城各挑一个最想去的地方。\n3. 如果连吃饭都得赶，就只去一座。"
      ]
    },
    {
      question: "想学编程，从哪里开始？",
      base: "编程学习有多种入门路径，你可以根据自己的兴趣、学习目标和时间安排，选择一门适合自己的编程语言。",
      replies: [
        "先用 Python 写个整理照片的小工具。每天都用得上的东西，更容易让你坚持学下去。",
        "就拿手机里那堆照片练手吧。试试用 Python 按月份把它们分好，顺便把编程的门道摸一摸。",
        "1. 安装 Python。\n2. 复制几张照片到练习文件夹。\n3. 写个小程序，按月份给照片分组。"
      ]
    }
  ];

  let step = 0;
  let chosen = false;
  let playing = !motion.matches;
  let visible = false;
  let timer;

  // Local cues for this story only. A user's explicit choice always wins.
  function recommend() {
    const text = retelling.value.trim();
    const result = text.search(/还.*伞|绕|两条街/);
    const cause = text.search(/借|下雨|下起|雨大|早上/);
    let recommendation = 1;
    let description = "你用自己的话把故事串了起来。";
    if (!text) {
      description = "还没有复述。你也可以直接选择回答方式。";
      recommendation = -1;
    } else if (/[“「『]|说[：:]/.test(text)) {
      description = "你让人物自己开口，像在现场听他们说话。";
    } else if (result >= 0 && (cause < 0 || result < cause)) {
      description = "你先讲了还伞这件事，再补上借伞的缘由。";
      if (cause < 0) description = "你开头就点出了故事里的关键细节。";
      recommendation = 0;
    } else if (/早|先|起初/.test(text) && /晚|后来|然后|最后|再|接着/.test(text)) {
      description = "你按时间顺序讲，事情的经过很清楚。";
      recommendation = 2;
    } else if (/啦|嘛|呗|呀|呢|那会儿|大伙/.test(text)) {
      description = "你的用词很口语化，像在跟朋友聊天。";
    }
    find("#voice-description").textContent = description;
    modes.forEach((mode, index) => {
      mode.closest("label").classList.toggle("recommended", index === recommendation);
      if (!chosen && index === Math.max(0, recommendation)) mode.checked = true;
    });
  }

  function reply() {
    const scene = conversations[step - 2];
    const mode = find("input[name=mode]:checked");
    find("#active-mode").textContent = mode.closest("label").querySelector("b").textContent;
    find("#answer").textContent = enabled.getAttribute("aria-checked") === "true"
      ? scene.replies[mode.value] : scene.base;
  }

  function schedule() {
    clearTimeout(timer);
    const running = playing && visible && !document.hidden;
    toggle.setAttribute("aria-label", playing ? "暂停演示" : "播放演示");
    toggle.classList.toggle("playing", playing);
    find("#answer").setAttribute("aria-live", running ? "off" : "polite");
    preview.classList.toggle("running", running);
    preview.style.setProperty("--duration", duration[step] + "ms");
    if (running) timer = setTimeout(() => show((step + 1) % steps.length), duration[step]);
  }

  function show(index) {
    step = index;
    steps.forEach((button, i) => {
      if (i === step) button.setAttribute("aria-current", "step");
      else button.removeAttribute("aria-current");
    });
    const chat = step >= 2;
    find("#story").hidden = step !== 0;
    find("#preferences").hidden = step !== 1;
    find("#chat").hidden = !chat;
    find(".phone__app img").hidden = chat;
    const model = step === 2 ? "ChatGPT" : "Claude";
    find(".phone__app b").textContent = chat ? model : "新语";
    if (step > 0) recommend();
    if (step === 1) enabled.setAttribute("aria-checked", "true");
    if (chat) {
      find("#chat-context").textContent = step === 4 ? "模型已升级 · 新对话" : "新对话";
      find("#question").textContent = conversations[step - 2].question;
      find("#speaker").textContent = model;
      reply();
      if (!motion.matches) find("#answer").animate(
        [{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }],
        { duration: 360, delay: 250, fill: "backwards" }
      );
    }
    next.textContent = ["查看推荐", "在 ChatGPT 中试试", "换到 Claude", "看看模型升级后", "再讲一次"][step];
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
  retelling.addEventListener("input", () => {
    pause();
    next.disabled = !retelling.value.trim();
  });
  modes.forEach((mode) => mode.addEventListener("change", () => {
    chosen = true;
    pause();
  }));
  enabled.addEventListener("click", () => {
    pause();
    enabled.setAttribute("aria-checked", enabled.getAttribute("aria-checked") !== "true");
    reply();
  });
  steps.forEach((button, index) => button.addEventListener("click", () => {
    playing = false;
    show(index);
  }));
  next.addEventListener("click", () => {
    playing = false;
    show((step + 1) % steps.length);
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
