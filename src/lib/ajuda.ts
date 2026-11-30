/**
 * Conteúdo da tela de Ajuda.
 *
 * Cada tópico explica uma tela do sistema. O tópico só aparece se o usuário
 * tem acesso àquela tela, e cada passo/dica pode exigir uma permissão extra
 * (ex.: "Novo membro" só para quem pode editar). Assim cada pessoa vê apenas
 * o que consegue fazer.
 */

export interface AcessoAjuda {
  isAdmin: boolean
  temPermissao: (chave: string) => boolean
  /** Permissões explícitas do perfil (sem a retrocompat "sem perfil = tudo"). */
  permissoes: Record<string, boolean | undefined>
}

type Regra = (a: AcessoAjuda) => boolean

export interface PassoAjuda {
  texto: string
  /** Se definido, o passo só aparece quando a regra for verdadeira. */
  se?: Regra
}

export interface TopicoAjuda {
  id: string
  titulo: string
  /** Nome do ícone (lucide) — resolvido na página. */
  icone: string
  /** Tela a que o tópico se refere (botão "Abrir a tela"). */
  href?: string
  /** Rotas que abrem este tópico pelo botão de ajuda flutuante. */
  rotas?: string[]
  resumo: string
  visivel: Regra
  passos: PassoAjuda[]
  dicas?: PassoAjuda[]
}

const perm = (chave: string): Regra => a => a.temPermissao(chave)
/** Permissão que não vale pela retrocompat (precisa estar marcada no perfil). */
const estrita = (...chaves: string[]): Regra => a => a.isAdmin || chaves.some(k => a.permissoes[k] === true)
const sempre: Regra = () => true

export const TOPICOS_AJUDA: TopicoAjuda[] = [
  {
    id: 'primeiros-passos',
    titulo: 'Primeiros passos',
    icone: 'Compass',
    resumo: 'Como se localizar no sistema: menu, congregação, tema e sua conta.',
    visivel: sempre,
    passos: [
      { texto: 'O menu à esquerda mostra só as telas que o seu perfil pode acessar. No celular, toque no botão ☰ no canto superior esquerdo para abrir o menu.' },
      { texto: 'Se você tem acesso a mais de uma congregação, use o seletor "Visualizando" no topo do menu. Ele filtra todas as telas (membros, aniversariantes, painel…) pela congregação escolhida.' },
      { texto: 'Clique no seu nome, no rodapé do menu, para abrir "Minha Conta" e trocar seu nome ou sua senha.' },
      { texto: 'O botão de sol/lua ao lado do seu nome alterna entre o tema claro e o escuro.' },
      { texto: 'Em qualquer tela, o botão redondo "?" no canto inferior direito abre esta ajuda já no assunto daquela tela.' },
    ],
    dicas: [
      { texto: 'Se uma tela que você precisa não aparece no menu, peça ao administrador para liberar no seu perfil de acesso.' },
      { texto: 'Para sair do sistema em um computador compartilhado, use o botão "Sair" no rodapé do menu.' },
    ],
  },
  {
    id: 'dashboard',
    titulo: 'Dashboard (painel)',
    icone: 'LayoutDashboard',
    href: '/dashboard',
    rotas: ['/dashboard'],
    resumo: 'Visão geral: totais, gráficos e aniversários da semana.',
    visivel: perm('dashboard'),
    passos: [
      { texto: 'Os cartões do topo mostram o total de membros, congregados e o total geral da congregação selecionada.' },
      { texto: 'Os gráficos dividem as pessoas por tipo, sexo, faixa etária, estado civil, cargo e departamento.' },
      { texto: 'Os quadros de aniversários (nascimento e casamento) mostram quem faz aniversário nesta semana e na anterior. Clique na boda de um casal para ver o nome e o significado dela.' },
      { texto: 'Quando um visitante vem 3 ou mais vezes em 28 dias, aparece um aviso com a opção de transformá-lo em membro.', se: perm('membros_editar') },
    ],
  },
  {
    id: 'membros',
    titulo: 'Membros',
    icone: 'Users',
    href: '/membros',
    rotas: ['/membros'],
    resumo: 'Lista de pessoas: buscar, filtrar, ver a ficha e manter os cadastros em dia.',
    visivel: perm('membros_ver'),
    passos: [
      { texto: 'Digite parte do nome em "Buscar por nome..." — a lista filtra enquanto você digita.' },
      { texto: 'Use os filtros de tipo (Membro, Congregado, Visitante), cargo, departamento e situação (ativos/inativos) para encontrar grupos de pessoas.' },
      { texto: 'A cor da borda do cartão indica o tipo: azul = Membro, verde = Congregado, laranja = Visitante.' },
      { texto: 'Clique no ícone de olho 👁 para abrir a ficha completa da pessoa, com contato, endereço, familiares, histórico e documentos.' },
      { texto: 'Na ficha, a seção "Documentos" (CPF, RG, título…) vem borrada para proteger os dados. Toque em "Mostrar" para ver e em "Ocultar" para borrar de novo.' },
      { texto: 'O selo amarelo ⚠ no cartão avisa que falta CPF, data de nascimento ou data de casamento (para casados). Marque "Mostrar dados faltando" para ver os selos e clique em "N com dados faltando" para listar só essas pessoas.' },
      { texto: 'Clique em "+ Novo Membro" para cadastrar uma pessoa com a ficha completa (veja o tópico "Como cadastrar um membro").', se: perm('membros_editar') },
      { texto: 'Clique em "Visitante" para um cadastro rápido: só nome, telefone, congregação e data da visita.', se: perm('membros_editar') },
      { texto: 'O lápis ✏ abre a ficha para edição.', se: perm('membros_editar') },
      { texto: 'O ícone de pessoa com X desativa o membro (saída). Informe a data e o motivo — a pessoa continua no sistema, só sai da lista de ativos. Para reativar, filtre "Somente inativos" e clique no ícone verde.', se: perm('membros_editar') },
      { texto: 'A lixeira 🗑 exclui o cadastro de vez. Prefira desativar: a exclusão não pode ser desfeita.', se: perm('membros_excluir') },
      { texto: 'Clique em "Exportar Excel" para baixar uma planilha com os membros e os campos que você escolher.', se: perm('membros_exportar') },
      { texto: 'Quando alguém preenche o formulário público, o cadastro aparece no quadro azul "Cadastros públicos pendentes" no topo da lista. Abra, confira os dados e clique em "Aprovar" ou "Rejeitar".', se: perm('recepcao') },
    ],
    dicas: [
      { texto: 'Toque no telefone do cartão para ligar direto pelo celular.' },
      { texto: 'A opção "Mostrar dados faltando" e o "Mostrar/Ocultar" dos documentos ficam guardados no seu navegador.' },
    ],
  },
  {
    id: 'cadastro-membro',
    titulo: 'Como cadastrar um membro',
    icone: 'UserPlus',
    href: '/membros',
    rotas: ['/membros/novo', '/membros/[id]/editar'],
    resumo: 'Passo a passo para preencher a ficha completa sem esquecer nada importante.',
    visivel: perm('membros_editar'),
    passos: [
      { texto: 'Na tela Membros, clique em "+ Novo Membro" (ou no lápis ✏ de alguém já cadastrado).' },
      { texto: 'Preencha o nome completo e escolha o tipo: Membro, Congregado ou Visitante.' },
      { texto: 'Escolha a congregação primeiro: os departamentos só aparecem depois disso, porque cada departamento pertence a uma congregação.' },
      { texto: 'Preencha data de nascimento, sexo, estado civil e telefone. Se a pessoa for casada, preencha também a data de casamento — ela aparece na Pauta e nos aniversários de casamento.' },
      { texto: 'Em documentos, informe o CPF. Campos com problema (CPF inválido, telefone incompleto, data no futuro) ficam vermelhos, mas não impedem de salvar — corrija quando puder.' },
      { texto: 'Em "Familiares", adicione cônjuge e filhos. Se o familiar já tem cadastro, vincule-o pela busca: assim a data de casamento é copiada para o cônjuge automaticamente.' },
      { texto: 'Em histórico eclesiástico registre batismo, consagrações, cartas de mudança etc. com a data e o local.' },
      { texto: 'Preencha "Data de entrada na igreja" para que a pessoa conte certo no painel de Crescimento.' },
      { texto: 'Clique em Salvar. Depois, abra a ficha pelo olho 👁 para conferir.' },
    ],
    dicas: [
      { texto: 'Não tem todos os dados agora? Salve assim mesmo. O selo amarelo ⚠ na lista lembra o que falta.' },
      { texto: 'Para visitantes, use o botão "Visitante" ou a tela Recepção: é bem mais rápido. Depois, use "Completar Cadastro" na ficha.' },
    ],
  },
  {
    id: 'recepcao',
    titulo: 'Recepção',
    icone: 'DoorOpen',
    href: '/recepcao',
    rotas: ['/recepcao'],
    resumo: 'Registrar visitantes no culto e acompanhar cada um depois.',
    visivel: perm('recepcao'),
    passos: [
      { texto: 'No quadro "Novo visitante", preencha o nome, o telefone, a congregação e a data da visita. Os campos "Quem convidou?" e "De onde essa pessoa vem?" são opcionais, mas ajudam no acompanhamento.' },
      { texto: 'Clique em "Registrar visitante". Se a congregação estiver configurada para avisar por WhatsApp, abre uma conversa com a mensagem pronta — escolha o dirigente ou o grupo da recepção e envie.' },
      { texto: 'Na lista abaixo, busque o visitante e abra-o e use "Registrar acompanhamento" para anotar contatos, visitas e observações.' },
      { texto: 'Use as mensagens prontas para mandar boas-vindas ou um convite pelo WhatsApp sem precisar digitar tudo.' },
    ],
    dicas: [
      { texto: 'Se o navegador bloquear a janela do WhatsApp, permita pop-ups para este site.' },
    ],
  },
  {
    id: 'pauta',
    titulo: 'Pauta da Semana',
    icone: 'CalendarCheck',
    href: '/pauta',
    rotas: ['/pauta'],
    resumo: 'A lista de avisos do culto: aniversários, bodas, pedidos de oração e recados.',
    visivel: perm('pauta_ver'),
    passos: [
      { texto: 'Use as setas ‹ › no topo para mudar de semana.' },
      { texto: 'Aniversariantes e casais com data de casamento cadastrada entram sozinhos na pauta. Por isso vale manter as datas em dia na tela Membros.' },
      { texto: 'Em cada seção (Aniversários, Aniversários de casamento, Pedidos de oração, Avisos da semana), use o botão de incluir para adicionar um item que não veio automático.', se: perm('pauta_editar') },
      { texto: 'Marque ✓ quando o item já foi falado no culto.', se: perm('pauta_editar') },
      { texto: 'Use o botão de adiar para passar um item para a semana seguinte.', se: perm('pauta_editar') },
      { texto: 'O ícone do WhatsApp abre uma conversa com a pessoa e uma mensagem sugerida (parabéns, por exemplo).' },
      { texto: 'Use "Copiar" para colar a pauta no WhatsApp do dirigente, ou "Imprimir" para levar em papel.' },
    ],
  },
  {
    id: 'crescimento',
    titulo: 'Crescimento',
    icone: 'TrendingUp',
    href: '/crescimento',
    rotas: ['/crescimento'],
    resumo: 'Quantas pessoas entraram e saíram em cada período.',
    visivel: perm('crescimento_ver'),
    passos: [
      { texto: 'Escolha o período (semana, mês, ano ou datas personalizadas) no topo da tela e use as setas para avançar ou voltar.' },
      { texto: 'Veja os novos, as saídas e o saldo. O gráfico de evolução mostra mês a mês.' },
      { texto: 'As saídas vêm das desativações feitas na tela Membros, com a data e o motivo informados.' },
    ],
    dicas: [
      { texto: 'Quem não tem "Data de entrada na igreja" conta no mês em que o cadastro foi criado. Preencha essa data para o painel ficar fiel.' },
    ],
  },
  {
    id: 'ofertas',
    titulo: 'Ofertas',
    icone: 'HandCoins',
    href: '/ofertas',
    rotas: ['/ofertas'],
    resumo: 'Lançar dízimos e ofertas por culto e consultar os resumos.',
    visivel: estrita('ofertas_lancar', 'ofertas_ver', 'ofertas_editar'),
    passos: [
      { texto: 'Clique em "Lançar oferta", escolha a congregação, a data e o culto (o sistema sugere o culto do dia da semana).', se: estrita('ofertas_lancar') },
      { texto: 'Informe os valores de dízimos, ofertas, missões e outros. Se quiser, detalhe por pessoa — dá para escolher alguém cadastrado ou digitar um nome novo.', se: estrita('ofertas_lancar') },
      { texto: 'A lista mostra os lançamentos do mês. Use "Mês atual" para voltar ao mês corrente.' },
      { texto: 'Use o botão "Corrigir" de um lançamento para ajustar os valores.', se: estrita('ofertas_editar') },
      { texto: 'Em "Resumo" veja os totais por período, por culto e por congregação, e exporte para planilha.', se: estrita('ofertas_ver') },
      { texto: 'Em "Pendentes de cadastro" aparecem os nomes digitados nos lançamentos que ainda não têm cadastro: vincule a um membro existente ou crie o cadastro.', se: perm('membros_editar') },
    ],
  },
  {
    id: 'aniversariantes',
    titulo: 'Aniversariantes',
    icone: 'Cake',
    href: '/aniversariantes',
    rotas: ['/aniversariantes'],
    resumo: 'Aniversários de nascimento e de casamento do mês.',
    visivel: perm('aniversariantes_ver'),
    passos: [
      { texto: 'Escolha a aba "Nascimento" ou "Casamento" e o mês.' },
      { texto: 'A cor do cartão indica a semana do aniversário. Clique na boda de um casal para ver o nome e o significado.' },
      { texto: 'Use "Exportar para Agenda" para baixar um arquivo que coloca os aniversários no Google Agenda ou no calendário do celular. Importar de novo atualiza os eventos sem duplicar.' },
    ],
    dicas: [
      { texto: 'Faltando gente? Confira se a data de nascimento ou de casamento está cadastrada (selo ⚠ na tela Membros).' },
      { texto: 'Na aba "📋 Completar datas" você preenche rapidamente as datas que faltam.', se: a => a.isAdmin || a.permissoes.registros_ver === true || a.permissoes.registros_editar === true },
    ],
  },
  {
    id: 'departamentos',
    titulo: 'Departamentos',
    icone: 'Building2',
    href: '/departamentos',
    rotas: ['/departamentos'],
    resumo: 'Grupos e ministérios (louvor, jovens, crianças…) e seus integrantes.',
    visivel: perm('departamentos_ver'),
    passos: [
      { texto: 'Clique em um departamento para ver quem participa e o cargo de cada pessoa.' },
      { texto: 'Clique em "Novo Departamento", informando o nome e a congregação a que ele pertence.', se: perm('departamentos_editar') },
      { texto: 'Dentro do departamento, use "Adicionar membro" e escolha a pessoa e o cargo (líder, vice, integrante…).', se: perm('departamentos_editar') },
      { texto: 'Use o lápis ao lado da pessoa para trocar o cargo, ou a lixeira para tirá-la do departamento.', se: perm('departamentos_editar') },
    ],
  },
  {
    id: 'congregacoes',
    titulo: 'Congregações',
    icone: 'Church',
    href: '/congregacoes',
    rotas: ['/congregacoes'],
    resumo: 'Dados de cada congregação: cultos, dirigente e avisos.',
    visivel: a => a.temPermissao('congregacoes_ver') || a.permissoes.cadastro_publico === true,
    passos: [
      { texto: 'Veja as congregações e quantas pessoas cada uma tem. Clique no card para ver a lista de pessoas.' },
      { texto: 'Clique em "N departamentos" no card para abrir a tela Departamentos só com os daquela congregação.', se: perm('departamentos_ver') },
      { texto: 'O ícone de link 🔗 abre o formulário público da congregação (veja o tópico "Cadastro Público").', se: perm('cadastro_publico') },
      { texto: 'Crie ou edite uma congregação: nome, nome oficial, cidade e os cultos da semana (usados na Pauta e nas Ofertas).', se: perm('congregacoes_editar') },
      { texto: 'Escolha o dirigente e marque "avisar por WhatsApp" para que a Recepção mande uma mensagem quando chegar um visitante.', se: perm('congregacoes_editar') },
      { texto: 'Ajuste as faixas etárias (crianças, jovens, adultos…) usadas nos gráficos.', se: perm('faixas_editar') },
    ],
  },
  {
    id: 'lista-aniversarios',
    titulo: 'Completar datas de aniversário',
    icone: 'ClipboardList',
    href: '/aniversariantes?aba=completar',
    resumo: 'Lista rápida para completar as datas de nascimento e de casamento.',
    visivel: a => a.isAdmin || a.permissoes.registros_ver === true || a.permissoes.registros_editar === true,
    passos: [
      { texto: 'Abra Aniversariantes no menu e clique na aba "📋 Completar datas".' },
      { texto: 'Escolha se quer completar a data de nascimento ou a de casamento.' },
      { texto: 'A barra de progresso mostra quantas pessoas já têm a data cadastrada.' },
      { texto: 'Clique em "Sem data" para listar só quem falta, ou busque a pessoa pelo nome.' },
      { texto: 'Clique no lápis ✏ ao lado da data, digite e confirme no ✓ (ou Enter). Salva na hora, sem abrir a ficha inteira.', se: a => a.isAdmin || a.permissoes.registros_editar === true },
    ],
  },
  {
    id: 'formulario-publico',
    titulo: 'Cadastro Público (formulário)',
    icone: 'Link2',
    href: '/congregacoes',
    resumo: 'Um link para a própria pessoa preencher o cadastro pelo celular.',
    visivel: perm('cadastro_publico'),
    passos: [
      { texto: 'Abra Congregações no menu. Cada congregação tem o seu link e a sua configuração.' },
      { texto: 'No card da congregação, clique no ícone de link 🔗 ("Formulário público").' },
      { texto: 'Use "Copiar" para mandar o link no grupo ou gerar um QR code, e "Abrir" para ver como a pessoa vai preencher.' },
      { texto: 'Marque quais blocos aparecem no formulário (endereço, documentos, vida espiritual…) e clique em "Salvar configuração". Nome, telefone e e-mail sempre aparecem.' },
      { texto: 'Os cadastros enviados aparecem em "Cadastros públicos pendentes", na tela Membros, para alguém aprovar.' },
    ],
  },
  {
    id: 'usuarios',
    titulo: 'Usuários e perfis de acesso',
    icone: 'UserCog',
    href: '/usuarios',
    rotas: ['/usuarios'],
    resumo: 'Quem acessa o sistema e o que cada pessoa pode ver ou fazer.',
    visivel: estrita('usuarios_gerenciar'),
    passos: [
      { texto: 'Crie primeiro um perfil de acesso (ex.: Secretário, Tesoureiro, Líder de jovens) e marque o que ele pode ver e editar.' },
      { texto: 'Crie o usuário com nome, e-mail e uma senha provisória e escolha o perfil. Deixe marcado "trocar senha no primeiro acesso".' },
      { texto: 'Se a pessoa só deve ver uma congregação ou alguns departamentos, marque essas restrições no usuário.' },
      { texto: 'Para bloquear o acesso de alguém, desative o usuário em vez de excluir.' },
    ],
    dicas: [
      { texto: 'Esta ajuda se adapta ao perfil: cada usuário só vê as instruções das telas que pode usar.' },
    ],
  },
  {
    id: 'minha-conta',
    titulo: 'Minha Conta',
    icone: 'KeyRound',
    href: '/minha-conta',
    rotas: ['/minha-conta'],
    resumo: 'Alterar seu nome e sua senha.',
    visivel: sempre,
    passos: [
      { texto: 'Clique no seu nome, no rodapé do menu.' },
      { texto: 'Em "Dados da conta" altere o nome que aparece no sistema.' },
      { texto: 'Para trocar a senha, digite a senha atual e a nova duas vezes (mínimo de 6 caracteres).' },
    ],
  },
]

/** Encontra o tópico da tela atual (para o botão "?" flutuante). */
export function topicoDaRota(pathname: string, search = ''): string | null {
  if (/^\/membros\/(novo|\d+\/editar)/.test(pathname)) return 'cadastro-membro'
  if (pathname.startsWith('/aniversariantes') && new URLSearchParams(search).get('aba') === 'completar') {
    return 'lista-aniversarios'
  }
  let melhor: { id: string; len: number } | null = null
  for (const t of TOPICOS_AJUDA) {
    for (const r of t.rotas ?? []) {
      if ((pathname === r || pathname.startsWith(r + '/')) && (!melhor || r.length > melhor.len)) {
        melhor = { id: t.id, len: r.length }
      }
    }
  }
  return melhor?.id ?? null
}
