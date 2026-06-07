<template>
  <div class="ai-page">
    <section class="chat-shell">
      <header class="chat-header">
        <div class="title-block">
          <el-icon><ChatDotRound /></el-icon>
          <div>
            <h1>智能客服</h1>
            <p>酒店预订、订单支付、取消退款和入住问题都可以问我</p>
          </div>
        </div>
        <el-button :icon="Delete" plain @click="clearChat">清空</el-button>
      </header>

      <main ref="messagesRef" class="chat-messages">
        <div
          v-for="msg in messages"
          :key="msg.id"
          :class="['message', msg.role]"
        >
          <el-avatar :size="36" :icon="msg.role === 'user' ? User : Service" />
          <div class="message-body">
            <div class="meta">{{ msg.role === 'user' ? '我' : '智能客服' }}</div>
            <div class="bubble">
              <template v-if="msg.content && msg.role === 'assistant'">
                <div v-if="formatAssistantMessage(msg.content).cards.length" class="rich-answer">
                  <p
                    v-for="paragraph in formatAssistantMessage(msg.content).intro"
                    :key="paragraph"
                    class="answer-text"
                  >
                    {{ paragraph }}
                  </p>

                  <div class="hotel-card-list">
                    <article
                      v-for="hotel in formatAssistantMessage(msg.content).cards"
                      :key="hotel.name"
                      class="hotel-card"
                    >
                      <div class="hotel-card-head">
                        <div>
                          <h3>{{ hotel.name }}</h3>
                          <p v-if="hotel.address" class="hotel-address">
                            <el-icon><Location /></el-icon>
                            {{ hotel.address }}
                          </p>
                        </div>
                        <div v-if="hotel.score" class="score-badge">
                          <el-icon><StarFilled /></el-icon>
                          {{ hotel.score }}
                        </div>
                      </div>

                      <div class="hotel-tags">
                        <span v-if="hotel.starLevel">{{ hotel.starLevel }}</span>
                        <span v-if="hotel.price">{{ hotel.price }}</span>
                        <span v-for="tag in hotel.tags" :key="tag">{{ tag }}</span>
                      </div>

                      <p v-if="hotel.feature" class="hotel-feature">{{ hotel.feature }}</p>

                      <div class="hotel-actions">
                        <el-button
                          size="small"
                          type="primary"
                          :icon="Search"
                          @click="askQuickTip(`帮我查看${hotel.name}的可订房型`)"
                        >
                          查房型
                        </el-button>
                        <el-button
                          size="small"
                          :icon="Calendar"
                          @click="askQuickTip(`继续按入住日期和人数筛选${hotel.name}`)"
                        >
                          继续筛选
                        </el-button>
                      </div>
                    </article>
                  </div>

                  <p
                    v-for="paragraph in formatAssistantMessage(msg.content).outro"
                    :key="paragraph"
                    class="answer-tip"
                  >
                    {{ paragraph }}
                  </p>
                </div>

                <div v-else class="plain-answer">
                  <p
                    v-for="paragraph in formatAssistantMessage(msg.content).paragraphs"
                    :key="paragraph"
                    class="answer-text"
                  >
                    {{ paragraph }}
                  </p>
                </div>
              </template>

              <p v-else-if="msg.content">{{ msg.content }}</p>
              <div v-if="msg.loading" class="typing">
                <span></span>
                <span></span>
                <span></span>
              </div>
            </div>
          </div>
        </div>
      </main>

      <div class="quick-actions">
        <el-button
          v-for="tip in quickTips"
          :key="tip.text"
          size="small"
          plain
          :icon="tip.icon"
          @click="askQuickTip(tip.text)"
        >
          {{ tip.label }}
        </el-button>
      </div>

      <footer class="chat-input">
        <el-input
          v-model="inputMessage"
          type="textarea"
          :autosize="{ minRows: 2, maxRows: 4 }"
          maxlength="1000"
          show-word-limit
          placeholder="请输入您的问题，例如：帮我推荐上海500元左右、适合亲子的酒店"
          @keydown.enter.exact.prevent="sendMessage"
        />
        <el-button
          type="primary"
          :icon="Promotion"
          :loading="sending"
          :disabled="!inputMessage.trim()"
          @click="sendMessage"
        >
          发送
        </el-button>
      </footer>
    </section>
  </div>
</template>

<script setup>
import { nextTick, ref } from 'vue'
import {
  Calendar,
  ChatDotRound,
  Delete,
  Location,
  Promotion,
  Search,
  Service,
  StarFilled,
  Tickets,
  User,
} from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { chatWithAi } from '@/api/modules/ai'

const STORAGE_KEY = 'hotel_ai_customer_service_messages'

const welcomeMessage = {
  id: 'welcome',
  role: 'assistant',
  content: '你好，我是酒店智能客服。告诉我城市、预算、入住日期、人数和偏好，我会帮你整理成更好对比的预订方案。',
}

const loadMessages = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')
    return saved.length ? saved : [welcomeMessage]
  } catch {
    return [welcomeMessage]
  }
}

const inputMessage = ref('')
const sending = ref(false)
const messagesRef = ref(null)
const messages = ref(loadMessages())

const quickTips = [
  { label: '上海500元', text: '帮我推荐上海500元左右的酒店', icon: Search },
  { label: '支付失败', text: '订单支付失败怎么办？', icon: Tickets },
  { label: '取消退款', text: '我想取消订单，退款规则是什么？', icon: Calendar },
  { label: '亲子入住', text: '亲子入住需要注意什么？', icon: User },
  { label: '商务出差', text: '商务出差怎么选房型？', icon: Service },
]

const persistMessages = () => {
  const cleanMessages = messages.value
    .filter((msg) => !msg.loading)
    .slice(-20)
    .map(({ id, role, content }) => ({ id, role, content }))
  localStorage.setItem(STORAGE_KEY, JSON.stringify(cleanMessages))
}

const scrollToBottom = () => {
  nextTick(() => {
    if (messagesRef.value) {
      messagesRef.value.scrollTop = messagesRef.value.scrollHeight
    }
  })
}

const buildHistory = () => messages.value
  .filter((msg) => !msg.loading && msg.id !== 'welcome')
  .slice(-10)
  .map((msg) => ({
    role: msg.role,
    content: msg.content,
  }))

const createMessage = (role, content, loading = false) => ({
  id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
  role,
  content,
  loading,
})

const cleanLine = (line) => line
  .replace(/\*\*/g, '')
  .replace(/^[-\s\d.、]+/, '')
  .trim()

const parseLabelValue = (line) => {
  const match = cleanLine(line).match(/^(酒店|名称|评分|地址|特点|亮点|特色|星级|价格|预算|提示|温馨提示)[:：]\s*(.+)$/)
  if (!match) return null
  return {
    label: match[1],
    value: match[2].trim(),
  }
}

const isHotelNameLine = (line) => {
  const value = cleanLine(line)
  if (!value || value.length > 34) return false
  if (/^(评分|地址|特点|亮点|特色|星级|价格|预算|提示|温馨提示)[:：]/.test(value)) return false
  return /酒店|宾馆|民宿|公寓|度假村|客栈/.test(value)
}

const extractHotelName = (line) => {
  const value = cleanLine(line)
  if (/^(根据|好的|您好|以上|建议|如果|温馨提示)/.test(value)) return null
  const match = value.match(/([\u4e00-\u9fa5A-Za-z0-9·（）()]+(?:酒店|宾馆|民宿|公寓|度假村|客栈))/)
  return match ? match[1] : null
}

const createHotelCard = (name) => ({
  name,
  score: '',
  address: '',
  feature: '',
  starLevel: '',
  price: '',
  tags: [],
})

const formatAssistantMessage = (content) => {
  const normalized = content
    .replace(/\r/g, '')
    .replace(/\*\*/g, '')
    .replace(/#{1,6}\s*/g, '')
    .trim()
  const lines = normalized.split('\n').map((line) => line.trim()).filter(Boolean)
  const intro = []
  const outro = []
  const cards = []
  let current = null

  lines.forEach((line) => {
    const pair = parseLabelValue(line)
    const hotelName = extractHotelName(line)

    if (pair?.label === '酒店' || pair?.label === '名称') {
      current = createHotelCard(pair.value)
      cards.push(current)
      return
    }

    if (hotelName && (!current || hotelName !== current.name) && (isHotelNameLine(line) || cards.length)) {
      current = createHotelCard(hotelName)
      cards.push(current)

      const rest = cleanLine(line).replace(hotelName, '').trim()
      const scoreMatch = rest.match(/评分[:：]?\s*([0-9.]+)/) || rest.match(/\b([0-9](?:\.[0-9])?)\s*(?:分|星)?/)
      const starMatch = rest.match(/([一二三四五六七八九0-9]+星)/)
      const addressMatch = rest.match(/(?:地址[:：]?)?([^，。；;]*?(?:区|路|街|大道|号)[^，。；;]*)/)
      if (scoreMatch) current.score = scoreMatch[1]
      if (starMatch) current.starLevel = starMatch[1]
      if (addressMatch) current.address = addressMatch[1].trim()
      return
    }

    if (current && pair) {
      if (pair.label === '评分') current.score = pair.value
      if (pair.label === '地址') current.address = pair.value
      if (['特点', '亮点', '特色'].includes(pair.label)) current.feature = pair.value
      if (pair.label === '星级') current.starLevel = pair.value
      if (['价格', '预算'].includes(pair.label)) current.price = pair.value
      if (['提示', '温馨提示'].includes(pair.label)) outro.push(pair.value)
      return
    }

    if (current && /^(品牌|说明)[:：]/.test(cleanLine(line))) {
      current.feature = cleanLine(line)
        .replace(/^品牌[:：][^说明]+/, '')
        .replace(/^说明[:：]/, '')
        .replace(/说明[:：]/, '')
        .trim()
      return
    }

    if (current && /^推荐理由[:：]/.test(cleanLine(line))) {
      current.feature = cleanLine(line).replace(/^推荐理由[:：]/, '')
      return
    }

    if (current && cleanLine(line).length <= 12 && /亲子|商务|高分|近地铁|景观|早餐|性价比/.test(cleanLine(line))) {
      current.tags.push(cleanLine(line))
      return
    }

    if (cards.length) {
      outro.push(cleanLine(line))
    } else {
      intro.push(cleanLine(line))
    }
  })

  const paragraphs = normalized
    .split(/\n{2,}|\n/)
    .map((item) => cleanLine(item))
    .filter(Boolean)

  return {
    intro: intro.length ? intro : ['我为你整理了这些更容易对比的选择：'],
    cards,
    outro,
    paragraphs,
  }
}

const askQuickTip = (tip) => {
  if (sending.value) return
  inputMessage.value = tip
  sendMessage()
}

const sendMessage = async () => {
  const text = inputMessage.value.trim()
  if (!text || sending.value) return

  const history = buildHistory()
  messages.value.push(createMessage('user', text))
  inputMessage.value = ''
  sending.value = true

  const assistantMessage = createMessage('assistant', '', true)
  messages.value.push(assistantMessage)
  scrollToBottom()

  try {
    const res = await chatWithAi({
      message: text,
      messages: history,
    })
    assistantMessage.content = res.data || '抱歉，我暂时没有生成回复。'
  } catch (error) {
    assistantMessage.content = '客服服务暂时不可用，请稍后再试。'
    ElMessage.error('智能客服请求失败')
  } finally {
    assistantMessage.loading = false
    sending.value = false
    persistMessages()
    scrollToBottom()
  }
}

const clearChat = async () => {
  try {
    await ElMessageBox.confirm('确认清空当前客服对话吗？', '提示', {
      type: 'warning',
      confirmButtonText: '清空',
      cancelButtonText: '取消',
    })
    messages.value = [welcomeMessage]
    persistMessages()
    scrollToBottom()
  } catch {
    // 用户取消时不需要提示。
  }
}
</script>

<style scoped>
.ai-page {
  min-height: calc(100vh - 96px);
  padding: 24px 16px;
  background: linear-gradient(180deg, #eef3f7 0%, #f7f9fb 42%, #f4f6f8 100%);
}

.chat-shell {
  max-width: 980px;
  height: calc(100vh - 144px);
  min-height: 620px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  background: #fff;
  border: 1px solid #d9e3ec;
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 12px 36px rgba(31, 45, 61, 0.08);
}

.chat-header {
  min-height: 76px;
  padding: 16px 20px;
  border-bottom: 1px solid #e6edf3;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  background: #fff;
}

.title-block {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.title-block :deep(.el-icon) {
  flex: 0 0 auto;
  width: 40px;
  height: 40px;
  border-radius: 8px;
  background: #0071c2;
  color: #fff;
  font-size: 22px;
}

.title-block h1 {
  margin: 0;
  font-size: 20px;
  line-height: 1.3;
  color: #1f2d3d;
}

.title-block p {
  margin: 4px 0 0;
  color: #606f7b;
  font-size: 13px;
}

.chat-messages {
  flex: 1;
  overflow-y: auto;
  padding: 22px 20px;
  display: flex;
  flex-direction: column;
  gap: 18px;
  background: #f8fafc;
}

.message {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  max-width: 88%;
}

.message.user {
  align-self: flex-end;
  flex-direction: row-reverse;
  max-width: 72%;
}

.message-body {
  min-width: 0;
}

.meta {
  margin-bottom: 6px;
  color: #83909c;
  font-size: 12px;
}

.message.user .meta {
  text-align: right;
}

.bubble {
  padding: 13px 15px;
  border-radius: 8px;
  background: #fff;
  border: 1px solid #e1e8ef;
  color: #1f2d3d;
  line-height: 1.72;
  word-break: break-word;
}

.message.assistant .bubble {
  min-width: min(720px, calc(100vw - 160px));
}

.bubble p {
  margin: 0;
}

.message.user .bubble {
  background: #0071c2;
  border-color: #0071c2;
  color: #fff;
}

.answer-text {
  color: #243447;
  font-size: 14px;
}

.answer-text + .answer-text {
  margin-top: 8px;
}

.plain-answer {
  display: grid;
  gap: 8px;
}

.hotel-card-list {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  margin: 12px 0;
}

.hotel-card {
  padding: 14px;
  border: 1px solid #dbe7f1;
  border-radius: 8px;
  background: #fbfdff;
  transition: border-color 0.2s ease, box-shadow 0.2s ease, transform 0.2s ease;
}

.hotel-card:hover {
  border-color: #84bde8;
  box-shadow: 0 8px 22px rgba(0, 113, 194, 0.12);
  transform: translateY(-1px);
}

.hotel-card-head {
  display: flex;
  justify-content: space-between;
  gap: 12px;
}

.hotel-card h3 {
  margin: 0;
  color: #172b4d;
  font-size: 15px;
  line-height: 1.45;
}

.hotel-address {
  margin-top: 7px;
  display: flex;
  align-items: flex-start;
  gap: 5px;
  color: #657786;
  font-size: 12px;
  line-height: 1.5;
}

.hotel-address .el-icon {
  flex: 0 0 auto;
  margin-top: 2px;
}

.score-badge {
  flex: 0 0 auto;
  height: 28px;
  padding: 0 8px;
  border-radius: 8px;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  background: #fff7e6;
  color: #a65f00;
  font-weight: 700;
  font-size: 13px;
}

.hotel-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 10px;
}

.hotel-tags span {
  padding: 2px 8px;
  border-radius: 999px;
  background: #eef6fc;
  color: #0068b7;
  font-size: 12px;
  line-height: 20px;
}

.hotel-feature {
  margin-top: 10px;
  color: #394b59;
  font-size: 13px;
  line-height: 1.65;
}

.hotel-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 12px;
}

.answer-tip {
  margin-top: 10px;
  padding: 9px 10px;
  border-left: 3px solid #f0b429;
  background: #fffaf0;
  color: #66512c;
  border-radius: 6px;
  font-size: 13px;
}

.typing {
  display: flex;
  gap: 5px;
  align-items: center;
  height: 18px;
}

.typing span {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #83909c;
  animation: typing 1s infinite ease-in-out;
}

.typing span:nth-child(2) {
  animation-delay: 0.15s;
}

.typing span:nth-child(3) {
  animation-delay: 0.3s;
}

@keyframes typing {
  0%, 80%, 100% {
    opacity: 0.35;
    transform: translateY(0);
  }
  40% {
    opacity: 1;
    transform: translateY(-4px);
  }
}

.quick-actions {
  padding: 10px 20px;
  border-top: 1px solid #e6edf3;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  background: #fff;
}

.chat-input {
  padding: 14px 20px 18px;
  border-top: 1px solid #e6edf3;
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 12px;
  align-items: end;
  background: #fff;
}

.chat-input :deep(.el-textarea__inner) {
  resize: none;
}

.chat-input .el-button {
  height: 40px;
}

@media (max-width: 768px) {
  .ai-page {
    min-height: calc(100vh - 64px);
    padding: 0;
  }

  .chat-shell {
    height: calc(100vh - 64px);
    min-height: 0;
    border: none;
    border-radius: 0;
  }

  .chat-header {
    align-items: flex-start;
  }

  .message,
  .message.user {
    max-width: 96%;
  }

  .message.assistant .bubble {
    min-width: 0;
  }

  .hotel-card-list {
    grid-template-columns: 1fr;
  }

  .chat-input {
    grid-template-columns: 1fr;
  }
}
</style>
