// List of 60 ENEM-style essay themes
export const THEMES_LIST = [
  "A persistência da violência contra a mulher na sociedade brasileira",
  "Desafios para a formação educacional de surdos no Brasil",
  "Manipulação do comportamento do usuário pelo controle de dados na internet",
  "Democratização do acesso ao cinema no Brasil",
  "O estigma associado às doenças mentais na sociedade brasileira",
  "Invisibilidade e registro civil: garantia de acesso à cidadania no Brasil",
  "Desafios para a valorização de comunidades e povos tradicionais no Brasil",
  "A inteligência artificial e os impactos no mercado de trabalho",
  "Caminhos para combater a intolerância religiosa no Brasil",
  "A questão do lixo e a sustentabilidade ambiental",
  "O combate ao trabalho escravo contemporâneo",
  "A importância da vacinação para a saúde pública",
  "Efeitos da polarização política nas relações sociais",
  "O papel do esporte na inclusão social",
  "Desafios do sistema carcerário brasileiro",
  "A crise hídrica e o consumo consciente de água",
  "O impacto dos influenciadores digitais na formação dos jovens",
  "Mobilidade urbana e o direito à cidade",
  "A preservação da Amazônia e a soberania nacional",
  "O envelhecimento da população brasileira e seus desafios",
  "A educação financeira como ferramenta de cidadania",
  "Combate ao bullying e ao cyberbullying nas escolas",
  "A cultura do cancelamento e a liberdade de expressão",
  "Obesidade infantil: uma questão de saúde pública",
  "O acesso à literatura como direito humano",
  "Os desafios da adoção no Brasil",
  "Turismo sustentável e preservação do patrimônio",
  "A precarização do trabalho na era dos aplicativos",
  "Segurança alimentar e combate à fome",
  "O papel da ciência no desenvolvimento do país",
  "Desafios para a doação de órgãos e tecidos no Brasil",
  "A importância do saneamento básico para a saúde da população",
  "Caminhos para a inclusão produtiva de pessoas com deficiência",
  "Impactos da inteligência artificial na educação brasileira",
  "O problema da automedicação na sociedade brasileira contemporânea",
  "Desafios para o combate à evasão escolar no ensino médio",
  "O descarte inadequado de medicamentos e seus impactos ambientais",
  "A importância da preservação das línguas indígenas no Brasil",
  "A saúde mental dos professores e os desafios da docência",
  "Caminhos para reduzir o desperdício de alimentos no Brasil",
  "Desafios para a reinserção social de ex-detentos",
  "O impacto das fake news no processo democrático brasileiro",
  "A mercantilização da infância e o consumismo infantil",
  "Caminhos para a promoção da doação de sangue no país",
  "O papel do voluntariado na transformação social brasileira",
  "Desafios para a garantia dos direitos da população em situação de rua",
  "Impactos do sedentarismo na saúde pública nacional",
  "A importância do aleitamento materno e o apoio às mães trabalhadoras",
  "Caminhos para combater a gordofobia na sociedade brasileira",
  "O limite entre a liberdade de expressão e o discurso de ódio na internet",
  "Desafios para a valorização do trabalho doméstico no Brasil",
  "O combate ao racismo estrutural nas instituições brasileiras",
  "A importância da representatividade negra e indígena na mídia",
  "Desafios para conter o avanço das ISTs entre jovens brasileiros",
  "O impacto do alcoolismo e de outras dependências na estrutura familiar",
  "A importância do investimento em saneamento básico para o IDH do Brasil",
  "Caminhos para democratizar a cultura e a arte nas periferias",
  "O combate à violência nos estádios de futebol brasileiros",
  "O desafio da inclusão digital para os idosos no Brasil",
  "A preservação do patrimônio histórico e cultural brasileiro"
];

// Helper to get a deterministic set of themes for a date (daily rotation)
export function getDailyThemes(count: number = 3): string[] {
  const now = new Date();
  
  // Get current time in Brasília Time
  const brazilTimeStr = now.toLocaleString("en-US", { timeZone: "America/Sao_Paulo" });
  const brazilDate = new Date(brazilTimeStr);
  
  // If it's before 10:00 AM, consider it "yesterday" for rotation purposes
  if (brazilDate.getHours() < 10) {
    brazilDate.setDate(brazilDate.getDate() - 1);
  }
  
  // Create a seed based on the date (Day + Month + Year)
  const seed = brazilDate.getDate() + (brazilDate.getMonth() * 31) + (brazilDate.getFullYear() * 365);
  
  const indices: number[] = [];
  let currentSeed = seed;
  
  while (indices.length < Math.min(count, THEMES_LIST.length)) {
    currentSeed = (currentSeed * 9301 + 49297) % 233280;
    const index = Math.floor(currentSeed) % THEMES_LIST.length;
    if (!indices.includes(index)) {
      indices.push(index);
    }
  }
  
  return indices.map(i => THEMES_LIST[i]);
}

// Helper to get a random theme from the list
export function getRandomTheme(): string {
  const randomIndex = Math.floor(Math.random() * THEMES_LIST.length);
  return THEMES_LIST[randomIndex];
}
