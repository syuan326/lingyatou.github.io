const greetings = {
  morning: [
    '早呀，老板！咱刚掀开门帘，第一缕阳光就让罐头占去啦。',
    '嘘，罐头还在睡。今早开张的第一笔生意，咱俩小声点谈～',
    '老板吃早饭没？咱买了两个包子，趁热分你一个！',
    '今早捡到一枚亮闪闪的扣子。老板，你瞧，像不像小太阳？'
  ],
  afternoon: [
    '午后的窗台刚好躺得下两只猫。老板，替咱看会儿店呗？',
    '咱给冰茶加了两片柠檬。老板，忙完这页就来歇歇脚吧～',
    '老板，挑了这么久，找到中意的宝贝没？要不要咱帮你留着？',
    '罐头把价签全扒拉乱了。趁咱还没理好，老板快挑一件！'
  ],
  evening: [
    '老板快看！夕阳把整条街都染成金色了，今天可赚大啦！',
    '黄昏街的灯一盏盏亮起来了。老板，要不要陪咱逛一圈？',
    '收摊前最后一单，送老板一小袋好运气，明天记得拆呀～',
    '刚才谁说要请咱吃烤鱼来着？咦，老板怎么往后退啦？'
  ],
  night: [
    '还没睡呀，老板？咱给你留了盏小灯，别把眼睛看累啦。',
    '账本合上，尾巴收好。老板，剩下的事就交给明天吧～',
    '罐头都打起小呼噜啦。老板，咱们也该去梦里寻宝了。',
    '今晚月亮圆得像枚银币。老板，咱把它赊给你做个好梦吧。'
  ]
}
const everyday = [
  '老板，下次路过黄昏街，也记得来找咱呀～',
  '奇珍铺里什么都卖，唯独这只罐头不卖。哎，你别自己往袋子里钻呀！',
  '今天的镇店之宝？嘿嘿，是老板刚刚翻到的那一页呀。',
  '这枚猫爪印就当收据啦，凭它可以找咱再换一个故事！'
]
let period, last, queue = []
function nextLine (chat) {
  const hour = new Date().getHours()
  const key = hour < 5 || hour >= 22 ? 'night' : hour < 11 ? 'morning' : hour < 17 ? 'afternoon' : 'evening'
  if (key !== period || !queue.length) {
    period = key
    queue = greetings[key].concat(everyday)
    for (let i = queue.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[queue[i], queue[j]] = [queue[j], queue[i]]
    }
    const first = queue.findIndex(line => line !== last && greetings[key].includes(line))
    queue.push(queue.splice(first, 1)[0])
  }
  last = queue.pop()
  chat.querySelector('.pardo-line').textContent = last
  const face = chat.querySelector('img')
  const src = last.includes('罐头') ? '/img/error-page.webp' : '/img/avatar.webp'
  if (face.getAttribute('src') !== src) face.src = src
}
function setupQuotes () {
  const chat = document.querySelector('.pardo-chat')
  if (!chat) return
  const button = chat.querySelector('.pardo-next')
  if (!button.hidden) return
  nextLine(chat)
  button.hidden = false
  button.addEventListener('click', () => nextLine(chat))
}
document.addEventListener('pjax:complete', setupQuotes)
setupQuotes()
