(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.DuplaConfig = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const DIFFICULTIES = {
    FACIL: { id: 'FACIL', label: 'FÁCIL', goal: 1000, speedMult: 1.0, spawnMult: 1.0, badgeColor: '#00f5d4' },
    MEDIO: { id: 'MEDIO', label: 'MÉDIO', goal: 2000, speedMult: 1.12, spawnMult: 1.1, badgeColor: '#00bbf9' },
    DIFICIL: { id: 'DIFICIL', label: 'DIFÍCIL', goal: 3500, speedMult: 1.25, spawnMult: 1.22, badgeColor: '#f15bb5' },
    EXTREMO: { id: 'EXTREMO', label: 'EXTREMO', goal: 5000, speedMult: 1.38, spawnMult: 1.35, badgeColor: '#fee440' }
  };

  const CHARACTERS = [
    {
      id: 'di5',
      name: 'Di5',
      role: 'Urbano Blindado',
      identity: 'Roupa urbana, detalhes roxos e cigarro como acessório visual',
      skillName: 'Escudo Urbano',
      skillDesc: 'Cria um escudo temporário que bloqueia o próximo impacto.',
      skillType: 'shield',
      cooldownMs: 11000,
      durationMs: 4500,
      palette: {
        skin: '#f1c27d',
        hair: '#1f1629',
        primary: '#6c2bd9',
        secondary: '#241b35',
        accent: '#c77dff',
        shoes: '#111118',
        eyes: '#1a1025'
      }
    },
    {
      id: 'wendel',
      name: 'Wendel',
      role: 'Artilheiro da Pista',
      identity: 'Roupa esportiva e chuteira',
      skillName: 'Chuteira Míssil',
      skillDesc: 'Chuta uma bola de futebol veloz que destrói obstáculos à frente.',
      skillType: 'projectile_ball',
      cooldownMs: 8500,
      durationMs: 1800,
      palette: {
        skin: '#d99b66',
        hair: '#18141c',
        primary: '#00b4d8',
        secondary: '#03045e',
        accent: '#fee440',
        shoes: '#ff006e',
        eyes: '#111111'
      }
    },
    {
      id: 'muniz',
      name: 'Muniz',
      role: 'Colina Histórica',
      identity: 'Identidade alvinegra e detalhes vascaínos',
      skillName: 'Espírito do Vasco',
      skillDesc: 'Impulso alvinegro invulnerável que destrói obstáculos próximos.',
      skillType: 'dash_clear',
      cooldownMs: 10500,
      durationMs: 2600,
      palette: {
        skin: '#e0ac69',
        hair: '#121212',
        primary: '#f8f9fa',
        secondary: '#141414',
        accent: '#e63946',
        shoes: '#141414',
        eyes: '#111111'
      }
    },
    {
      id: 'joao',
      name: 'João',
      role: 'Piloto Turbo',
      identity: 'Roupa de piloto e capacete',
      skillName: 'Carrinho Turbo',
      skillDesc: 'Dispara com velocidade turbo destruindo obstáculos na faixa.',
      skillType: 'turbo_kart',
      cooldownMs: 11000,
      durationMs: 2800,
      palette: {
        skin: '#f5cfa0',
        hair: '#3d2817',
        primary: '#ef233c',
        secondary: '#edf2f4',
        accent: '#00bbf9',
        shoes: '#2b2d42',
        eyes: '#1d3557'
      }
    },
    {
      id: 'douglas',
      name: 'Douglas',
      role: 'Guerreiro Urbano',
      identity: 'Roupa de combate e espada',
      skillName: 'Corte de Espada',
      skillDesc: 'Golpeia com a espada cortando obstáculos próximos.',
      skillType: 'sword_slash',
      cooldownMs: 8000,
      durationMs: 1400,
      palette: {
        skin: '#e2a878',
        hair: '#221c24',
        primary: '#3a5a40',
        secondary: '#1b263b',
        accent: '#a8dadc',
        shoes: '#1b1b1e',
        eyes: '#111111'
      }
    },
    {
      id: 'nalu',
      name: 'Nalu',
      role: 'Luz Dourada',
      identity: 'Visual mágico, cabelos claros e brilho dourado',
      skillName: 'Aura Dourada',
      skillDesc: 'Ativa bônus de pontuação 2x para a dupla por alguns segundos.',
      skillType: 'score_boost',
      cooldownMs: 13000,
      durationMs: 5000,
      palette: {
        skin: '#ffd6ba',
        hair: '#ffe066',
        primary: '#ffd166',
        secondary: '#9b5de5',
        accent: '#fff3b0',
        shoes: '#7209b7',
        eyes: '#3a86ff'
      }
    },
    {
      id: 'beatriz',
      name: 'Beatriz',
      role: 'Guardiã das Águas',
      identity: 'Roupa azul com detalhes aquáticos',
      skillName: 'Onda Aquática',
      skillDesc: 'Lança uma onda azul que limpa obstáculos das duas faixas.',
      skillType: 'wave_clear',
      cooldownMs: 12000,
      durationMs: 2200,
      palette: {
        skin: '#f3c69f',
        hair: '#2b1e1a',
        primary: '#0077b6',
        secondary: '#00b4d8',
        accent: '#90e0ef',
        shoes: '#023e8a',
        eyes: '#0077b6'
      }
    },
    {
      id: 'vitor',
      name: 'Vitor',
      role: 'Veloz Clássico',
      identity: 'Visual com referências ao Sonic e Mario, conforme a variante',
      skillName: 'Super Velocidade',
      skillDesc: 'Explosão de velocidade retrô com invulnerabilidade temporária.',
      skillType: 'speed_invuln',
      cooldownMs: 10000,
      durationMs: 2800,
      variants: [
        {
          id: 'sonic',
          label: 'Variante Sonic',
          palette: {
            skin: '#f1c27d',
            hair: '#0055ff',
            primary: '#0066ff',
            secondary: '#1d3557',
            accent: '#ffe600',
            shoes: '#e63946',
            eyes: '#00b4d8'
          }
        },
        {
          id: 'mario',
          label: 'Variante Mario',
          palette: {
            skin: '#f1c27d',
            hair: '#4a2c18',
            primary: '#e63946',
            secondary: '#1d4ed8',
            accent: '#ffd166',
            shoes: '#5c3317',
            eyes: '#1d3557'
          }
        }
      ],
      palette: {
        skin: '#f1c27d',
        hair: '#0055ff',
        primary: '#0066ff',
        secondary: '#1d3557',
        accent: '#ffe600',
        shoes: '#e63946',
        eyes: '#00b4d8'
      }
    },
    {
      id: 'julya',
      name: 'Julya',
      role: 'Pilota Neon',
      identity: 'Roupa rosa e capacete de motociclista',
      skillName: 'Moto Turbo',
      skillDesc: 'Acelera com imunidade temporária e brilho rosa neon.',
      skillType: 'moto_boost',
      cooldownMs: 10500,
      durationMs: 2800,
      palette: {
        skin: '#f5cba7',
        hair: '#2c1824',
        primary: '#f15bb5',
        secondary: '#2b193d',
        accent: '#ff9ebb',
        shoes: '#1a1124',
        eyes: '#5e17eb'
      }
    },
    {
      id: 'junior',
      name: 'Junior',
      role: 'Comediante da Tropa',
      identity: 'Visual descontraído e expressão engraçada',
      skillName: 'Projétil Cômico',
      skillDesc: 'Arremessa um projétil maluco que estoura obstáculos à frente.',
      skillType: 'projectile_comic',
      cooldownMs: 8500,
      durationMs: 1800,
      palette: {
        skin: '#e0ac69',
        hair: '#2b1f18',
        primary: '#fb8500',
        secondary: '#219ebc',
        accent: '#ffb703',
        shoes: '#023047',
        eyes: '#111111'
      }
    },
    {
      id: 'clarinha',
      name: 'Clarinha',
      role: 'Ritmo & Energia',
      identity: 'Roupa colorida e visual de dança',
      skillName: 'Dança Especial',
      skillDesc: 'Onda musical que destrói obstáculos próximos e dá pontos extras.',
      skillType: 'dance_pulse',
      cooldownMs: 9500,
      durationMs: 2400,
      palette: {
        skin: '#f1c27d',
        hair: '#4a2511',
        primary: '#ff4d6d',
        secondary: '#7209b7',
        accent: '#00f5d4',
        shoes: '#ffbe0b',
        eyes: '#3a0ca3'
      }
    },
    {
      id: 'taynara',
      name: 'Taynara',
      role: 'Força Natural',
      identity: 'Roupas verdes e elementos naturais',
      skillName: 'Prisão de Raízes',
      skillDesc: 'Invoca raízes que prendem e quebram os próximos obstáculos.',
      skillType: 'nature_roots',
      cooldownMs: 9500,
      durationMs: 2200,
      palette: {
        skin: '#e5b887',
        hair: '#243b24',
        primary: '#2d6a4f',
        secondary: '#1b4332',
        accent: '#74c69d',
        shoes: '#402e20',
        eyes: '#1b4332'
      }
    },
    {
      id: 'matheus',
      name: 'Matheus',
      role: 'Sombra Furtiva',
      identity: 'Roupa escura e aparência furtiva',
      skillName: 'Invisibilidade',
      skillDesc: 'Fica invisível e atravessa obstáculos sem sofrer dano.',
      skillType: 'stealth_phase',
      cooldownMs: 11000,
      durationMs: 3500,
      palette: {
        skin: '#e8be94',
        hair: '#11111a',
        primary: '#22223b',
        secondary: '#4a4e69',
        accent: '#9a8c98',
        shoes: '#0b0b12',
        eyes: '#c9ada7'
      }
    },
    {
      id: 'emily',
      name: 'Emily',
      role: 'Mestra do Lanche',
      identity: 'Roupa casual e detalhes de hambúrguer',
      skillName: 'Hambúrguer Voador',
      skillDesc: 'Lança um super hambúrguer que derruba vários obstáculos.',
      skillType: 'projectile_burger',
      cooldownMs: 9000,
      durationMs: 2000,
      palette: {
        skin: '#f5cfa0',
        hair: '#5c3317',
        primary: '#ff9f1c',
        secondary: '#e71d36',
        accent: '#2ec4b6',
        shoes: '#3d2817',
        eyes: '#2b1b10'
      }
    },
    {
      id: 'lais',
      name: 'Lais',
      role: 'Feiticeira Cósmica',
      identity: 'Visual mágico com detalhes prismáticos',
      skillName: 'Feitiço Prismático',
      skillDesc: 'Dispara um raio prismático que limpa obstáculos e soma bônus.',
      skillType: 'prism_beam',
      cooldownMs: 11500,
      durationMs: 2400,
      palette: {
        skin: '#f7d3b5',
        hair: '#5a189a',
        primary: '#7b2cbf',
        secondary: '#3c096c',
        accent: '#00f5d4',
        shoes: '#240046',
        eyes: '#ff66d9'
      }
    }
  ];

  function getCharacterById(id) {
    return CHARACTERS.find((c) => c.id === id) || CHARACTERS[0];
  }

  function getCharacterPalette(id, variantId) {
    const char = getCharacterById(id);
    if (char.variants && variantId) {
      const found = char.variants.find((v) => v.id === variantId);
      if (found) return found.palette;
    }
    return char.palette;
  }

  // Deterministic PRNG (Mulberry32) so both clients generate the exact same obstacle stream
  function createRng(seed) {
    let a = (Number(seed) >>> 0) || 1337;
    return function () {
      let t = (a += 0x6d2b79f5);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const GAME_CONSTANTS = {
    VIRTUAL_WIDTH: 960,
    VIRTUAL_HEIGHT: 540,
    LANE_Y: [332, 434],
    PLAYER_X: 170,
    BASE_SPEED: 265,
    MAX_SPEED: 470,
    SPEED_ACCEL: 2.4,
    GRAVITY: 2150,
    JUMP_VELOCITY: -760,
    CROUCH_DURATION_MS: 550,
    POINTS_PER_SECOND: 18,
    POINTS_PER_DESTROYED: 45,
    MAX_PLAYERS_PER_ROOM: 2,
    RECONNECT_GRACE_MS: 30000
  };

  return {
    DIFFICULTIES,
    CHARACTERS,
    GAME_CONSTANTS,
    getCharacterById,
    getCharacterPalette,
    createRng
  };
}));
