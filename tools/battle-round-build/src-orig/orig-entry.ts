import { createApp, reactive, type App as VueApp } from 'vue';
import { createPinia } from 'pinia';
import HeroApp from './英灵功能/App.vue';
import { useHeroSpiritStore } from './英灵功能/store';
import PlannerApp from './剧情规划大师/App.vue';
import { usePlotPlannerStore } from './剧情规划大师/store';
import SummaryApp from './总结助手/App.vue';
import MusicApp from './音乐盒/App.vue';

export type OrigModuleName = 'hero' | 'planner' | 'summary' | 'music';

const COMPONENT_MAP: Record<OrigModuleName, any> = {
  hero: HeroApp,
  planner: PlannerApp,
  summary: SummaryApp,
  music: MusicApp,
};

const sharedPinia = createPinia();

/** 桥接宿主自动结构化摘要上下文给剧情规划大师 */
function wireSummaryProvider() {
  try {
    const plannerStore = usePlotPlannerStore(sharedPinia);
    plannerStore.setSummaryProvider(() => {
      const ST = (window as any).ST;
      const store = ST && ST.store;
      const chat = store && store.activeChat && store.activeChat();
      if (!chat || !ST || typeof ST.compactionVolumesOf !== 'function') return '';
      return ST.compactionVolumesOf(chat).join('\n\n');
    });
  } catch (e) {
    console.warn('[orig-entry] 绑定结构化摘要提供者失败:', e);
  }
}

/** 预热英灵殿运行时与正文叙事注入钩子（无需先打开英灵殿面板） */
export function prewarmHeroSpirit(): void {
  try {
    const heroStore = useHeroSpiritStore(sharedPinia);
    heroStore.loadHeroesFromWorldbook();
    heroStore.refreshSpiritRuntime();
    (window as any).ISERIA_HERO_ENGINE = {
      openByName: (name: string) => heroStore.openHeroByName(name),
      getPrompt: () => heroStore.buildNarrativeContextPrompt(),
      refresh: () => {
        heroStore.loadHeroesFromWorldbook();
        heroStore.refreshSpiritRuntime();
      },
    };
  } catch (e) {
    console.warn('[orig-entry] prewarmHeroSpirit 失败:', e);
  }
}

/**
 * 1:1 挂载原卡四大 Vue 3 源码应用（英灵功能 / 剧情规划大师 / 总结助手 / 音乐盒）
 * 原样保留其完整 Pinia store 与业务逻辑，全部通过主窗口 ST_HOST_BRIDGE 通信
 */
export function mount(name: OrigModuleName, container: HTMLElement): { unmount: () => void } {
  const Comp = COMPONENT_MAP[name];
  if (!Comp) throw new Error('未知原卡模块: ' + name);

  const props =
    name === 'hero' || name === 'music'
      ? { panelState: reactive({ expanded: true, collapsed: false }) }
      : {};

  const app: VueApp = createApp(Comp, props);
  app.use(sharedPinia);
  app.config.errorHandler = (err, _instance, info) => {
    console.error('[orig-modules][' + name + '] 运行异常:', info, err);
  };

  if (name === 'planner') wireSummaryProvider();
  if (name === 'hero') prewarmHeroSpirit();

  try {
    app.mount(container);
  } catch (err: any) {
    console.error('[orig-modules][' + name + '] 挂载失败:', err);
    container.innerHTML =
      '<div class="empty-box" style="color:#962920;">模块「' +
      name +
      '」加载异常：' +
      String((err && err.message) || err) +
      '</div>';
  }

  return {
    unmount() {
      try {
        app.unmount();
      } catch {
        /* ignore */
      }
    },
  };
}
