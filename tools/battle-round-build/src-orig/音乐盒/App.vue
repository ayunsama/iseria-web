<template>
  <FloatingPanelDemo
    :expanded="panelState.expanded"
    :collapsed="panelState.collapsed"
    icon-type="music"
    color-theme="brown"
    shape="square"
    :animate="store.playing"
  >
    <div class="mbx-shell">
      <!-- 精致羊皮纸分段 Tab 栏 -->
      <div class="mbx-tabs">
        <button
          v-for="t in tabs"
          :key="t.id"
          type="button"
          class="mbx-tab"
          :class="{ active: tab === t.id }"
          @click="tab = t.id"
        >
          <span>{{ t.icon }}</span>
          <span>{{ t.label }}</span>
          <span v-if="t.id === 'list' && store.tracks.length" class="mbx-badge">{{ store.tracks.length }}</span>
          <span v-if="t.id === 'scene' && store.sceneRules.length" class="mbx-badge">{{ store.sceneRules.length }}</span>
        </button>
      </div>

      <!-- ============ 播放页（古典黄铜留声机卡片） ============ -->
      <div v-if="tab === 'play'" class="mbx-pane">
        <div class="mbx-turntable">
          <div class="mbx-vinyl" :class="{ spinning: store.playing }">
            <div class="mbx-vinyl-ring"></div>
            <div class="mbx-vinyl-core">♪</div>
          </div>
          <div class="mbx-track-meta">
            <div class="mbx-now" :class="{ muted: !store.currentTrackTitle }">
              {{ store.currentTrackTitle || '尚未奏响乐章' }}
            </div>
            <div class="mbx-scene-pill" :class="{ active: !!store.currentScene }">
              <template v-if="store.currentScene">境况 · {{ store.currentScene }}</template>
              <template v-else-if="store.settings.autoSwitch && !store.autoDisabled">聆听场景更迭中…</template>
              <template v-else>手动播控模式</template>
            </div>
          </div>
        </div>

        <div class="mbx-progress-wrap">
          <div class="mbx-progress">
            <div class="mbx-progress-fill" :style="{ width: store.progress + '%' }"></div>
          </div>
          <div class="mbx-progress-meta">
            <span>{{ store.playing ? '正在演奏' : (store.currentTrackTitle ? '已暂停' : '空闲') }}</span>
            <span>{{ Math.round(store.progress) }}%</span>
          </div>
        </div>

        <div class="mbx-btns">
          <button type="button" class="mbx-btn" title="上一首" @click="store.playNext(-1)">⏮</button>
          <button type="button" class="mbx-btn mbx-btn-main" title="播放/暂停" @click="store.togglePlay()">
            {{ store.playing ? '⏸' : '▶' }}
          </button>
          <button type="button" class="mbx-btn" title="下一首" @click="store.playNext(1)">⏭</button>
        </div>

        <div class="mbx-card">
          <div class="mbx-row">
            <span class="mbx-icon">音量</span>
            <input
              class="mbx-range"
              type="range"
              min="0"
              max="100"
              :value="store.volume"
              @input="onVolume($event)"
            >
            <span class="mbx-val">{{ store.volume }}%</span>
          </div>
          <div class="mbx-divider"></div>
          <div class="mbx-row mbx-switch-row">
            <label class="mbx-label">
              <input type="checkbox" :checked="store.settings.autoSwitch && !store.autoDisabled" @change="toggleAuto">
              <span>随剧情场景自动切歌</span>
            </label>
            <button type="button" class="mbx-mini-btn" @click="store.detectAndApplyScene()">↺ 立即检测</button>
          </div>
        </div>

        <div v-if="!store.tracks.length" class="mbx-cta-hint">
          曲库当前为空，切换至「<b>曲目列表</b>」粘贴音频直链 / 网易云歌曲链接或导入本地音频即可开播。
        </div>
      </div>

      <!-- ============ 曲目列表页 ============ -->
      <div v-if="tab === 'list'" class="mbx-pane">
        <div class="mbx-card">
          <div class="mbx-card-title">添加乐曲</div>
          <div class="mbx-add">
            <input
              v-model="newUrl"
              class="mbx-input"
              placeholder="粘贴音频直链或网易云歌曲链接…"
              @keyup.enter="addByUrl"
            >
            <button type="button" class="mbx-addbtn" :disabled="resolvingNetease" @click="addByUrl">
              {{ resolvingNetease ? '解析中…' : '添加' }}
            </button>
          </div>
          <div class="mbx-hint">支持 MP3/OGG/WAV 直链，或网易云免费单曲链接（music.163.com/song?id=…）自动解析。</div>
          <div class="mbx-file-row">
            <label class="mbx-file">
              + 导入本地音频
              <input type="file" accept="audio/*" style="display:none" @change="onFile">
            </label>
            <span class="mbx-hint">建议 ≤ 5MB（上限 8MB）</span>
          </div>
        </div>

        <div class="mbx-tracks">
          <div
            v-for="(t, i) in store.tracks"
            :key="i"
            class="mbx-track"
            :class="{ active: t.title === store.currentTrackTitle }"
          >
            <span
              class="mbx-track-title"
              title="点击立即播放"
              @click="store.playTrack(t)"
            >
              <span class="mbx-track-ico">{{ t.title === store.currentTrackTitle && store.playing ? '▶' : (t.source === 'file' ? '▣' : (t.source === 'netease' ? '♪' : '◈')) }}</span>
              <span class="mbx-track-name">{{ t.title }}</span>
            </span>
            <button type="button" class="mbx-del" title="删除曲目" @click="store.removeTrack(i)">✕</button>
          </div>
          <div v-if="!store.tracks.length" class="mbx-empty">
            暂无曲目。在上方添加网络链接、网易云单曲，或导入本地音频文件。
          </div>
        </div>
      </div>

      <!-- ============ 场景规则页 ============ -->
      <div v-if="tab === 'scene'" class="mbx-pane">
        <div class="mbx-hint-box">
          自动监测 <b>{{ store.settings.varPaths.join(' / ') }}</b> 与最新楼层关键词，命中即自动切换绑定乐曲。
        </div>

        <div class="mbx-presets">
          <span class="mbx-preset-lbl">快捷模板：</span>
          <button type="button" class="mbx-chip" @click="addPresetRule('酒馆旅店', '酒馆,旅店,壁炉,麦酒,吟游诗人')">+ 酒馆</button>
          <button type="button" class="mbx-chip" @click="addPresetRule('激战时刻', '战斗,拔剑,偷袭,魔物,战斗开始')">+ 战斗</button>
          <button type="button" class="mbx-chip" @click="addPresetRule('城镇集市', '城镇,王都,集市,港口,街道')">+ 城镇</button>
          <button type="button" class="mbx-chip" @click="addPresetRule('秘境迷宫', '迷宫,地下城,遗迹,深渊,废土')">+ 迷宫</button>
        </div>

        <div v-for="(r, i) in store.sceneRules" :key="i" class="mbx-rule">
          <div class="mbx-rule-head">
            <input v-model="r.name" class="mbx-input mbx-rule-name" placeholder="场景名（如：酒馆）" @change="store.saveToVariables()">
            <button type="button" class="mbx-del" title="删除规则" @click="store.removeSceneRule(i)">删除</button>
          </div>
          <input v-model="r.keywordsText" class="mbx-input" placeholder="触发关键词，逗号分隔（如：酒馆,吧台,壁炉）" @change="store.saveToVariables()">
          <select v-model="r.trackTitle" class="mbx-input" @change="store.saveToVariables()">
            <option value="">— 选择绑定乐曲 —</option>
            <option v-for="t in store.tracks" :key="t.title" :value="t.title">{{ t.title }}</option>
          </select>
        </div>

        <button type="button" class="mbx-addbtn mbx-addbtn-wide" @click="addRule">＋ 新增自定义场景规则</button>

        <div class="mbx-card mbx-settings">
          <label class="mbx-label">
            <input type="checkbox" v-model="store.settings.checkVariables" @change="store.saveToVariables()">
            <span>监测变量通道（地点/状态）</span>
          </label>
          <label class="mbx-label">
            <input type="checkbox" v-model="store.settings.checkMessages" @change="store.saveToVariables()">
            <span>监测正文消息关键词</span>
          </label>
        </div>
      </div>
    </div>
  </FloatingPanelDemo>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import FloatingPanelDemo from '../悬浮按钮/FloatingPanelDemo.vue';
import { useMusicBoxStore } from './store';

defineProps<{
  panelState: { expanded: boolean; collapsed: boolean };
}>();

const store = useMusicBoxStore();

const tabs = [
  { id: 'play', icon: '♪', label: '留声机' },
  { id: 'list', icon: '≡', label: '曲目列表' },
  { id: 'scene', icon: '✦', label: '场景切歌' },
];
const tab = ref('play');

const newUrl = ref('');
const resolvingNetease = ref(false);

async function addByUrl(): Promise<void> {
  const url = newUrl.value.trim();
  if (!url) return;
  newUrl.value = '';

  const m = url.match(/music\.163\.com\/(?:#\/)?song\?id=(\d+)/);
  if (m) {
    const songId = m[1];
    if (resolvingNetease.value) return;
    resolvingNetease.value = true;
    if (typeof toastr !== 'undefined') toastr.info('正在解析网易云链接…', '音乐盒');
    const track = await store.resolveNeteaseTrack(songId);
    resolvingNetease.value = false;
    if (track) {
      if (typeof toastr !== 'undefined') toastr.success(`已添加「${track.title}」`, '音乐盒');
    } else {
      if (typeof toastr !== 'undefined') {
        toastr.error('网易云解析失败：可能是 VIP 曲目/无版权，或解析服务暂不可用，请改用直链或免费单曲', '音乐盒');
      }
    }
    return;
  }

  store.addTrack({ url });
  if (typeof toastr !== 'undefined') toastr.success('已添加乐曲', '音乐盒');
}

function onFile(e: Event): void {
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;
  if (file.size > 8 * 1024 * 1024) {
    if (typeof toastr !== 'undefined') toastr.error('文件过大（>8MB），请使用网络链接', '音乐盒');
    input.value = '';
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    store.addTrack({
      title: file.name.replace(/\.[a-z0-9]+$/i, ''),
      url: String(reader.result || ''),
      source: 'file',
    });
    if (typeof toastr !== 'undefined') toastr.success(`已添加「${file.name}」`, '音乐盒');
  };
  reader.onerror = () => {
    if (typeof toastr !== 'undefined') toastr.error('文件读取失败', '音乐盒');
  };
  reader.readAsDataURL(file);
  input.value = '';
}

function addRule(): void {
  store.addSceneRule({ name: `场景${store.sceneRules.length + 1}` });
}

function addPresetRule(name: string, keywordsText: string): void {
  store.addSceneRule({ name, keywordsText, trackTitle: '' });
  if (typeof toastr !== 'undefined') toastr.info(`已添加「${name}」规则，请选择绑定曲目`, '音乐盒');
}

function onVolume(e: Event): void {
  const v = Number((e.target as HTMLInputElement).value);
  store.setVolume(v);
}

function toggleAuto(e: Event): void {
  const checked = (e.target as HTMLInputElement).checked;
  store.settings.autoSwitch = checked;
  store.autoDisabled = !checked;
  store.saveToVariables();
}
</script>

<style scoped>
.mbx-shell {
  width: 100%;
  font-size: 13px;
  color: #291e14;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

/* 顶部分段 Tab */
.mbx-tabs {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 6px;
  padding: 4px;
  border-radius: 10px;
  background: #ebe0c6;
  border: 1px solid rgba(145, 108, 52, 0.35);
}
.mbx-tab {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  background: transparent;
  border: 1px solid transparent;
  color: #5a4630;
  font-family: "Noto Serif SC", Georgia, serif;
  font-size: 12.5px;
  font-weight: 600;
  cursor: pointer;
  padding: 6px 8px;
  border-radius: 7px;
  transition: all 0.16s ease;
}
.mbx-tab:hover {
  color: #962920;
  background: rgba(255, 253, 248, 0.65);
}
.mbx-tab.active {
  background: #fbf6ea;
  border-color: rgba(153, 115, 54, 0.55);
  color: #962920;
  box-shadow: 0 2px 6px rgba(72, 55, 38, 0.1);
}
.mbx-badge {
  font-size: 10.5px;
  padding: 0 5px;
  border-radius: 999px;
  background: rgba(150, 41, 32, 0.12);
  color: #962920;
  font-family: sans-serif;
}

.mbx-pane {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

/* 古典黄铜黑胶留声机视觉卡 */
.mbx-turntable {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 16px;
  border-radius: 12px;
  background: linear-gradient(145deg, #fbf6ea, #f0e4ca);
  border: 1.5px solid rgba(153, 115, 54, 0.52);
  box-shadow: inset 0 0 0 3px #fbf6ea, inset 0 0 0 4px rgba(153, 115, 54, 0.2), 0 4px 12px rgba(72, 55, 38, 0.08);
}
.mbx-vinyl {
  width: 66px;
  height: 66px;
  border-radius: 50%;
  flex-shrink: 0;
  background:
    repeating-radial-gradient(circle at center, #3b2a1b 0 2px, #2b1d12 2px 5px);
  border: 2.5px solid #b88b3d;
  box-shadow: 0 4px 12px rgba(41, 30, 20, 0.26);
  display: grid;
  place-items: center;
  position: relative;
}
.mbx-vinyl.spinning {
  animation: mbxSpin 9s linear infinite;
}
@keyframes mbxSpin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}
.mbx-vinyl-ring {
  position: absolute;
  inset: 12px;
  border-radius: 50%;
  border: 1px dashed rgba(226, 186, 108, 0.45);
}
.mbx-vinyl-core {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: linear-gradient(135deg, #d7aa55, #962920);
  border: 1.5px solid #fbf6ea;
  color: #fffaf0;
  font-size: 12px;
  display: grid;
  place-items: center;
  font-weight: 700;
}
.mbx-track-meta {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.mbx-now {
  font-family: "Noto Serif SC", Georgia, serif;
  font-size: 15px;
  font-weight: 700;
  color: #291e14;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.mbx-now.muted {
  color: #7c6850;
}
.mbx-scene-pill {
  align-self: flex-start;
  padding: 2px 9px;
  border-radius: 999px;
  font-size: 11.5px;
  background: rgba(153, 115, 54, 0.14);
  border: 1px solid rgba(153, 115, 54, 0.32);
  color: #5d462b;
}
.mbx-scene-pill.active {
  background: rgba(150, 41, 32, 0.12);
  border-color: rgba(150, 41, 32, 0.35);
  color: #962920;
  font-weight: 600;
}

/* 进度条 */
.mbx-progress-wrap {
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.mbx-progress {
  height: 7px;
  border-radius: 999px;
  background: #e3d5b7;
  border: 1px solid rgba(145, 108, 52, 0.3);
  overflow: hidden;
}
.mbx-progress-fill {
  height: 100%;
  background: linear-gradient(90deg, #b88b3d, #962920);
  border-radius: 999px;
  transition: width 0.25s ease;
}
.mbx-progress-meta {
  display: flex;
  justify-content: space-between;
  font-size: 11px;
  color: #7a664e;
}

/* 播控三键 */
.mbx-btns {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 16px;
  padding: 4px 0;
}
.mbx-btn {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  border: 1.5px solid rgba(153, 115, 54, 0.55);
  background: #fbf6ea;
  color: #483726;
  font-size: 15px;
  display: grid;
  place-items: center;
  cursor: pointer;
  transition: all 0.16s ease;
  box-shadow: 0 2px 6px rgba(72, 55, 38, 0.1);
}
.mbx-btn:hover {
  border-color: #962920;
  color: #962920;
  transform: translateY(-1px);
  background: #fffdf8;
}
.mbx-btn-main {
  width: 52px;
  height: 52px;
  font-size: 20px;
  background: linear-gradient(180deg, #b5362b, #962920);
  border-color: #7d1f18;
  color: #fff9ee;
  box-shadow: 0 4px 14px rgba(150, 41, 32, 0.34);
}
.mbx-btn-main:hover {
  filter: brightness(1.07);
  color: #ffffff;
  background: linear-gradient(180deg, #b5362b, #962920);
}

/* 卡片容器 */
.mbx-card {
  padding: 12px 14px;
  border-radius: 10px;
  background: #fbf6ea;
  border: 1px solid rgba(145, 108, 52, 0.34);
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.mbx-card-title {
  font-family: "Noto Serif SC", Georgia, serif;
  font-size: 13.5px;
  font-weight: 700;
  color: #291e14;
}
.mbx-divider {
  height: 1px;
  background: rgba(145, 108, 52, 0.24);
}
.mbx-row {
  display: flex;
  align-items: center;
  gap: 10px;
}
.mbx-switch-row {
  justify-content: space-between;
}
.mbx-icon {
  font-size: 12px;
  color: #5a4630;
  font-weight: 600;
  white-space: nowrap;
}
.mbx-range {
  flex: 1;
  accent-color: #962920;
  cursor: pointer;
}
.mbx-val {
  font-size: 12px;
  font-weight: 600;
  color: #483726;
  min-width: 34px;
  text-align: right;
}
.mbx-label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12.5px;
  color: #291e14;
  cursor: pointer;
}
.mbx-label input {
  accent-color: #962920;
}
.mbx-mini-btn {
  padding: 4px 10px;
  border-radius: 6px;
  border: 1px solid rgba(145, 108, 52, 0.45);
  background: #f5edd9;
  color: #483726;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.14s;
}
.mbx-mini-btn:hover {
  border-color: #962920;
  color: #962920;
  background: #fffdf8;
}
.mbx-cta-hint {
  padding: 10px 12px;
  border-radius: 8px;
  border: 1px dashed rgba(145, 108, 52, 0.48);
  background: rgba(251, 246, 234, 0.72);
  font-size: 12px;
  color: #6e5a44;
  line-height: 1.6;
}

/* 列表页 */
.mbx-add {
  display: flex;
  gap: 7px;
}
.mbx-input {
  flex: 1;
  min-width: 0;
  padding: 7px 10px;
  border-radius: 7px;
  border: 1px solid rgba(145, 108, 52, 0.45);
  background: #fffdf8;
  color: #291e14;
  font-size: 12.5px;
  outline: none;
}
.mbx-input:focus {
  border-color: #962920;
  box-shadow: 0 0 0 2px rgba(150, 41, 32, 0.12);
}
.mbx-addbtn {
  padding: 7px 14px;
  border-radius: 7px;
  border: 1px solid #84221a;
  background: linear-gradient(180deg, #b5362b, #962920);
  color: #fff9ee;
  font-size: 12.5px;
  font-weight: 700;
  cursor: pointer;
  white-space: nowrap;
}
.mbx-addbtn:hover { filter: brightness(1.06); }
.mbx-addbtn:disabled { opacity: 0.55; cursor: not-allowed; }
.mbx-addbtn-wide { width: 100%; }

.mbx-file-row {
  display: flex;
  align-items: center;
  gap: 10px;
}
.mbx-file {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 12px;
  border-radius: 7px;
  border: 1px dashed #997336;
  background: #f5edd9;
  color: #483726;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}
.mbx-file:hover {
  border-color: #962920;
  color: #962920;
  background: #fffdf8;
}
.mbx-hint {
  font-size: 11.5px;
  color: #7c6850;
  line-height: 1.5;
}
.mbx-hint-box {
  padding: 9px 12px;
  border-radius: 8px;
  background: #fbf6ea;
  border: 1px solid rgba(145, 108, 52, 0.3);
  font-size: 12px;
  color: #5a4630;
  line-height: 1.55;
}

.mbx-tracks {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.mbx-track {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 11px;
  border-radius: 8px;
  background: #fbf6ea;
  border: 1px solid rgba(145, 108, 52, 0.3);
  transition: all 0.14s;
}
.mbx-track:hover {
  border-color: rgba(150, 41, 32, 0.45);
  background: #fffdf8;
}
.mbx-track.active {
  background: rgba(150, 41, 32, 0.08);
  border-color: rgba(150, 41, 32, 0.45);
}
.mbx-track-title {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 7px;
  cursor: pointer;
  color: #291e14;
  font-weight: 500;
}
.mbx-track.active .mbx-track-title {
  color: #962920;
  font-weight: 700;
}
.mbx-track-name {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.mbx-del {
  border: 1px solid rgba(150, 41, 32, 0.28);
  background: rgba(150, 41, 32, 0.07);
  color: #962920;
  font-size: 11.5px;
  padding: 2px 7px;
  border-radius: 5px;
  cursor: pointer;
}
.mbx-del:hover {
  background: #962920;
  color: #fffaf0;
}
.mbx-empty {
  padding: 18px 14px;
  text-align: center;
  border-radius: 9px;
  border: 1px dashed rgba(145, 108, 52, 0.45);
  color: #7c6850;
  font-size: 12.5px;
}

/* 场景页 */
.mbx-presets {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}
.mbx-preset-lbl {
  font-size: 11.5px;
  color: #7c6850;
}
.mbx-chip {
  padding: 3px 9px;
  border-radius: 999px;
  border: 1px solid rgba(145, 108, 52, 0.45);
  background: #fbf6ea;
  color: #483726;
  font-size: 11.5px;
  cursor: pointer;
}
.mbx-chip:hover {
  border-color: #962920;
  color: #962920;
  background: #fffdf8;
}
.mbx-rule {
  display: flex;
  flex-direction: column;
  gap: 7px;
  padding: 10px 12px;
  border-radius: 9px;
  background: #fbf6ea;
  border: 1px solid rgba(145, 108, 52, 0.35);
}
.mbx-rule-head {
  display: flex;
  gap: 7px;
  align-items: center;
}
.mbx-rule-name {
  font-weight: 700;
}
.mbx-settings {
  flex-direction: row;
  flex-wrap: wrap;
  justify-content: space-between;
}
</style>
