import { readFileSync } from 'node:fs';

export interface Release {
  version: string;
  date: string;
  dateRu: string;
}

declare const data: Release;
export { data };

export default {
  watch: ['../../package.json', '../../CHANGELOG.md'],
  load(files: string[]): Release {
    const read = (name: string): string => readFileSync(files.find((file) => file.endsWith(name)) ?? '', 'utf8');
    const { version } = JSON.parse(read('package.json')) as { version: string };
    const heading = new RegExp(`^## \\[${version.replaceAll('.', '\\.')}\\] - (\\d{4})-(\\d{2})-(\\d{2})$`, 'm');
    const match = heading.exec(read('CHANGELOG.md'));

    if (!match) {
      throw new Error(`CHANGELOG.md has no dated section for ${version}`);
    }

    const [, year, month, day] = match;

    return { version, date: `${year}-${month}-${day}`, dateRu: `${day}.${month}.${year}` };
  },
};
