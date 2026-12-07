export function safeNext(value: string | null): string {
  return value === '/redefinir-senha' ? value : '/perfil';
}
export function passwordError(password: string, confirmation: string): string | null {
  if (password.length < 12 || password.length > 128) return 'Use uma senha com 12 a 128 caracteres.';
  if (password !== confirmation) return 'As senhas não coincidem.';
  return null;
}
export function authError(error: { code?: string; status?: number }): string {
  if (error.status === 429 || error.code === 'over_email_send_rate_limit' || error.code === 'over_request_rate_limit') return 'Muitas tentativas. Aguarde alguns minutos e tente novamente.';
  switch (error.code) {
    case 'invalid_credentials': return 'E-mail ou senha incorretos.';
    case 'email_not_confirmed': return 'Não foi possível entrar nesta conta. Tente novamente em instantes.';
    case 'user_already_exists':
    case 'email_exists': return 'Este e-mail já tem uma conta. Entre ou recupere sua senha.';
    case 'email_address_not_authorized': return 'O envio de e-mails ainda está restrito pelo provedor. Tente novamente quando o serviço de e-mail estiver disponível.';
    case 'weak_password': return 'Escolha uma senha mais forte, com pelo menos 12 caracteres.';
    case 'same_password': return 'Escolha uma senha diferente da atual.';
    case 'reauthentication_needed': return 'Entre novamente para alterar sua senha.';
    case 'signup_disabled': return 'Novos cadastros estão temporariamente indisponíveis.';
    default: return 'Não foi possível concluir agora. Confira os dados e tente novamente.';
  }
}
