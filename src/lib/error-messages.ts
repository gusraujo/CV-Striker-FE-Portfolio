const DEFAULT_FALLBACK_MESSAGE = 'Ocorreu um erro inesperado. Tente novamente.';

export function getHttpErrorMessage(status: number, fallbackMessage?: string): string {
  if (status === 400) return 'Verifique as informações e tente novamente.';
  if (status === 401) return 'Sua sessão expirou. Faça login novamente.';
  if (status === 402) return 'Esta ação não está disponível no seu plano atual. Faça upgrade para continuar.';
  if (status === 403) return 'Você não tem permissão para esta ação.';
  if (status === 404) return 'Não encontramos o recurso solicitado.';
  if (status === 409) return 'Este registro já existe ou já foi processado.';
  if (status === 422) return 'Os dados enviados são inválidos. Revise e tente novamente.';
  if (status === 429) return 'Já existe uma operação em andamento ou houve excesso de tentativas. Aguarde um momento.';
  if (status >= 500) return 'O serviço está indisponível no momento. Tente novamente em instantes.';
  return fallbackMessage ?? DEFAULT_FALLBACK_MESSAGE;
}

export function getSafeErrorMessage(error: unknown, fallbackMessage?: string): string {
  if (typeof error === 'object' && error !== null) {
    const maybeStatus = (error as { status?: unknown }).status;
    if (typeof maybeStatus === 'number') {
      return getHttpErrorMessage(maybeStatus, fallbackMessage);
    }

    const maybeName = (error as { name?: unknown }).name;
    if (maybeName === 'PlanLimitError') {
      return 'Você atingiu o limite do seu plano para esta ação. Faça upgrade para continuar.';
    }

    if (maybeName === 'AnalysisInProgressError') {
      return 'Já existe uma análise em andamento. Aguarde a conclusão para tentar novamente.';
    }
  }

  return fallbackMessage ?? DEFAULT_FALLBACK_MESSAGE;
}
