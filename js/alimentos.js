/* ============================================================
   Controle Pessoal — tabela de alimentos da calculadora (Dieta › Comida).
   Por 100 g: kcal, proteína, carboidrato e gordura (g). A maior parte
   vem da Tabela TACO (Unicamp); o que a TACO não tem saiu da USDA.
   Valores aproximados: conferir na fonte antes de confiar a dieta neles.
   "unidades" são medidas caseiras em gramas, pra não ter que pesar.
   ============================================================ */

const ALIMENTOS = [
  // Cereais, pães e massas
  { nome: 'Arroz branco cozido', kcal: 128, p: 2.5, c: 28.1, g: 0.2, unidades: [['colher de sopa', 25], ['escumadeira', 90]] },
  { nome: 'Arroz integral cozido', kcal: 124, p: 2.6, c: 25.8, g: 1.0, unidades: [['colher de sopa', 25], ['escumadeira', 90]] },
  { nome: 'Macarrão cozido', kcal: 157, p: 5.8, c: 30.9, g: 0.9, unidades: [['pegador', 110]] },
  { nome: 'Cuscuz de milho cozido', kcal: 113, p: 2.2, c: 25.3, g: 0.7 },
  { nome: 'Aveia em flocos', kcal: 394, p: 13.9, c: 66.6, g: 8.5, unidades: [['colher de sopa', 15]] },
  { nome: 'Pão francês', kcal: 300, p: 8.0, c: 58.6, g: 3.1, unidades: [['unidade', 50]] },
  { nome: 'Pão de forma', kcal: 266, p: 7.6, c: 50.6, g: 3.3, unidades: [['fatia', 25]] },
  { nome: 'Pão de queijo', kcal: 363, p: 5.1, c: 34.2, g: 24.6, unidades: [['unidade', 25]] },
  { nome: 'Tapioca (goma)', kcal: 240, p: 0.0, c: 60.0, g: 0.0, unidades: [['colher de sopa', 20]] },

  // Leguminosas e tubérculos
  { nome: 'Feijão carioca cozido', kcal: 76, p: 4.8, c: 13.6, g: 0.5, unidades: [['concha', 140]] },
  { nome: 'Feijão preto cozido', kcal: 77, p: 4.5, c: 14.0, g: 0.5, unidades: [['concha', 140]] },
  { nome: 'Lentilha cozida', kcal: 93, p: 6.3, c: 16.3, g: 0.5, unidades: [['concha', 140]] },
  { nome: 'Grão-de-bico cozido', kcal: 164, p: 8.9, c: 27.4, g: 2.6 },
  { nome: 'Batata inglesa cozida', kcal: 52, p: 1.2, c: 11.9, g: 0.0 },
  { nome: 'Batata doce cozida', kcal: 77, p: 0.6, c: 18.4, g: 0.1 },
  { nome: 'Mandioca cozida', kcal: 125, p: 0.6, c: 30.1, g: 0.3 },
  { nome: 'Batata frita', kcal: 267, p: 5.0, c: 35.6, g: 13.1 },

  // Carnes, peixes e ovos
  { nome: 'Peito de frango grelhado', kcal: 159, p: 32.0, c: 0.0, g: 2.5, unidades: [['filé', 120]] },
  { nome: 'Patinho grelhado', kcal: 219, p: 35.9, c: 0.0, g: 7.3, unidades: [['bife', 100]] },
  { nome: 'Carne moída refogada', kcal: 212, p: 26.7, c: 0.0, g: 10.9, unidades: [['colher de sopa', 25]] },
  { nome: 'Lombo de porco assado', kcal: 210, p: 35.7, c: 0.0, g: 6.4 },
  { nome: 'Tilápia grelhada', kcal: 128, p: 26.2, c: 0.0, g: 2.7, unidades: [['filé', 120]] },
  { nome: 'Salmão grelhado', kcal: 206, p: 22.1, c: 0.0, g: 12.4, unidades: [['posta', 150]] },
  { nome: 'Atum em lata (em água)', kcal: 116, p: 25.5, c: 0.0, g: 0.8, unidades: [['lata drenada', 120]] },
  { nome: 'Ovo cozido', kcal: 146, p: 13.3, c: 0.6, g: 9.5, unidades: [['unidade', 50]] },
  { nome: 'Ovo frito', kcal: 240, p: 15.6, c: 1.2, g: 18.6, unidades: [['unidade', 50]] },
  { nome: 'Clara de ovo', kcal: 52, p: 10.9, c: 0.7, g: 0.2, unidades: [['unidade', 33]] },

  // Leite e derivados
  { nome: 'Leite integral', kcal: 61, p: 3.2, c: 4.7, g: 3.3, unidades: [['copo 200 ml', 200]] },
  { nome: 'Leite desnatado', kcal: 35, p: 3.4, c: 4.9, g: 0.1, unidades: [['copo 200 ml', 200]] },
  { nome: 'Iogurte natural integral', kcal: 51, p: 4.1, c: 1.9, g: 3.0, unidades: [['pote 170 g', 170]] },
  { nome: 'Queijo minas frescal', kcal: 264, p: 17.4, c: 3.2, g: 20.2, unidades: [['fatia', 30]] },
  { nome: 'Queijo muçarela', kcal: 330, p: 22.6, c: 3.0, g: 25.2, unidades: [['fatia', 15]] },
  { nome: 'Requeijão', kcal: 257, p: 9.6, c: 2.4, g: 23.4, unidades: [['colher de sopa', 30]] },
  { nome: 'Whey protein', kcal: 400, p: 80.0, c: 8.0, g: 6.0, unidades: [['dose', 30]] },

  // Frutas
  { nome: 'Banana prata', kcal: 98, p: 1.3, c: 26.0, g: 0.1, unidades: [['unidade', 70]] },
  { nome: 'Maçã', kcal: 56, p: 0.3, c: 15.2, g: 0.0, unidades: [['unidade', 130]] },
  { nome: 'Laranja pera', kcal: 37, p: 1.0, c: 8.9, g: 0.1, unidades: [['unidade', 140]] },
  { nome: 'Mamão papaia', kcal: 40, p: 0.5, c: 10.4, g: 0.1 },
  { nome: 'Morango', kcal: 30, p: 0.9, c: 6.8, g: 0.3 },
  { nome: 'Uva', kcal: 53, p: 0.7, c: 13.6, g: 0.2 },
  { nome: 'Abacate', kcal: 96, p: 1.2, c: 6.0, g: 8.4 },

  // Verduras e legumes
  { nome: 'Alface', kcal: 11, p: 1.3, c: 1.7, g: 0.2 },
  { nome: 'Tomate', kcal: 15, p: 1.1, c: 3.1, g: 0.2, unidades: [['unidade', 100]] },
  { nome: 'Cenoura crua', kcal: 34, p: 1.3, c: 7.7, g: 0.2 },
  { nome: 'Brócolis cozido', kcal: 25, p: 2.1, c: 4.4, g: 0.5 },
  { nome: 'Abobrinha cozida', kcal: 15, p: 1.1, c: 3.0, g: 0.2 },

  // Gorduras, oleaginosas e doces
  { nome: 'Azeite de oliva', kcal: 884, p: 0.0, c: 0.0, g: 100.0, unidades: [['colher de sopa', 13]] },
  { nome: 'Manteiga', kcal: 726, p: 0.4, c: 0.1, g: 82.4, unidades: [['colher de chá', 5]] },
  { nome: 'Pasta de amendoim', kcal: 588, p: 25.0, c: 20.0, g: 50.0, unidades: [['colher de sopa', 15]] },
  { nome: 'Amendoim torrado', kcal: 606, p: 22.5, c: 18.7, g: 54.0 },
  { nome: 'Castanha de caju', kcal: 570, p: 18.5, c: 29.1, g: 46.3 },
  { nome: 'Açúcar', kcal: 387, p: 0.3, c: 99.5, g: 0.0, unidades: [['colher de chá', 5]] },
  { nome: 'Mel', kcal: 309, p: 0.0, c: 84.0, g: 0.0, unidades: [['colher de sopa', 20]] },
  { nome: 'Chocolate ao leite', kcal: 540, p: 7.2, c: 59.6, g: 30.3 },
];
