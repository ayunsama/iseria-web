import { createApp, reactive } from 'vue';
import App from './App.vue';
import { ensureGlobalShims, STREAMING_CTX_KEY, type StreamingMessageContext } from './host-shims';

export interface MountHandle {
  unmount: () => void;
  updateContext: (patch: Partial<StreamingMessageContext>) => void;
}

/**
 * 1:1 移植版原卡「战斗轮」Web 端挂载接口
 * 由 adventure/js/tavern-ui.js 在正文流开战楼层原地挂载
 */
export function mount(
  container: HTMLElement,
  initialCtx: StreamingMessageContext,
): MountHandle {
  ensureGlobalShims();
  const ctx = reactive<StreamingMessageContext>({
    message_id: Number(initialCtx?.message_id || 0),
    message: String(initialCtx?.message || ''),
    during_streaming: Boolean(initialCtx?.during_streaming),
  });

  const app = createApp(App);
  app.provide(STREAMING_CTX_KEY, ctx);
  app.mount(container);

  return {
    unmount() {
      try {
        app.unmount();
      } catch {
        /* ignore */
      }
    },
    updateContext(patch: Partial<StreamingMessageContext>) {
      if (patch.message_id !== undefined) ctx.message_id = Number(patch.message_id);
      if (patch.message !== undefined) ctx.message = String(patch.message);
      if (patch.during_streaming !== undefined) ctx.during_streaming = Boolean(patch.during_streaming);
    },
  };
}

export function isBattleMessage(text: string): boolean {
  return /⚔️战斗轮|【战斗开始】/.test(String(text || ''));
}
