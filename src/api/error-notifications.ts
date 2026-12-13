export interface ApiErrorNotice { friendlyMessage: string; details: string }
type Listener = (notice: ApiErrorNotice) => void;
const listeners = new Set<Listener>();
export const subscribeApiErrors = (listener: Listener) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
export function notifyApiError(status: number | undefined, error: unknown) {
  const serialized = typeof error === 'string' ? error : JSON.stringify(error, null, 2);
  const notice = { friendlyMessage: 'Não foi possível concluir a solicitação. Confira os detalhes da API e tente novamente.', details: [status ? `HTTP ${status}` : 'Falha de conexão com a API', serialized || String(error || 'Sem detalhes retornados pela API.')].join('\n') };
  listeners.forEach((listener) => listener(notice));
}
