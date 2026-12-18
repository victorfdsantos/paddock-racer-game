// Raiz do projeto e estado de prontidao da fundacao para os testes de QA.
// QA_ROOT permite apontar para outra copia do projeto (ex.: uma branch exportada)
// sem mexer no checkout compartilhado.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));

export const PROJECT_ROOT = process.env.QA_ROOT
  ? path.resolve(process.env.QA_ROOT)
  : path.resolve(HERE, '..', '..', '..');

// Arquivos minimos para o splash existir. Sem eles o teste fica PENDENTE (T1.1).
export const FUNDACAO_ARQUIVOS = ['index.html', 'src/main.js'];

export function arquivosAusentes() {
  return FUNDACAO_ARQUIVOS.filter((rel) => !fs.existsSync(path.join(PROJECT_ROOT, rel)));
}
