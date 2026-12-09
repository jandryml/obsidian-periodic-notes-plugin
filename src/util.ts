export async function createFile(
  app: App,
  options: {
    locale: string;
    templateFile: string;
    folder: string;
    file: string;
    tag?: string;
    newLeaf?: boolean;
  },
) {
  if (!app) {
    return;
  }

  const { templateFile, folder, file, tag, locale, newLeaf } = options;
  const templateTFile = app.vault.getAbstractFileByPath(templateFile!);
  const finalFile = file.match(/\.md$/) ? file : `${file}.md`;

  if (!templateTFile) {
    return new Notice(
      getI18n(locale)[`${ERROR_MESSAGE}NO_TEMPLATE_EXIST`] + templateFile,
    );
  }

  if (templateTFile instanceof TFile) {
    const templateContent = await app.vault.cachedRead(templateTFile);

    if (!folder || !finalFile) {
      return;
    }

    const tFile = app.vault.getAbstractFileByPath(finalFile);

    if (tFile && tFile instanceof TFile) {
      return await app.workspace.getLeaf(newLeaf).openFile(tFile);
    }

    if (!app.vault.getAbstractFileByPath(folder)) {
      app.vault.createFolder(folder);
    }

    const fileCreated = await app.vault.create(finalFile, templateContent);

    await app.fileManager.processFrontMatter(fileCreated, frontMatter => {
      if (!tag) {
        return;
      }

      frontMatter.tags = frontMatter.tags || [];
      frontMatter.tags.push(tag.replace(/^#/, ''));
      frontMatter.aliases = tag;
    });
    await sleep(30); 
    await app.workspace.getLeaf(newLeaf).openFile(fileCreated);
  }
}

export function isDarkTheme() {
  const el = document.querySelector('body');
  return el?.className.split(' ').includes('theme-dark') ?? false;
}

export async function createPeriodicFile(
  day: Dayjs,
  periodType: string,
  settings: PluginSettings,
  app: App | undefined,
  newLeaf: boolean = false,
): Promise<void> {
  if (!app || !settings.periodicNotesPath) {
    return;
  }

  const locale = window.localStorage.getItem('language') || 'en';
  const date = dayjs(day.format()).locale(locale);

  let templateFile = '';
  let folder = '';
  let file = '';

  const year = date.format('YYYY');
  let value;

  if (periodType === DAILY) {
    folder = `${settings.periodicNotesPath}/${year}/${periodType}/${String(
      date.month() + 1,
    ).padStart(2, '0')}`;
    value = date.format('YYYY-MM-DD');
  } else if (periodType === WEEKLY) {
    folder = `${settings.periodicNotesPath}/${date.format(
      'gggg',
    )}/${periodType}`;
    value = date.format('gggg-[W]ww');
  } else if (periodType === MONTHLY) {
    folder = `${settings.periodicNotesPath}/${year}/${periodType}`;
    value = date.format('YYYY-MM');
  } else if (periodType === QUARTERLY) {
    folder = `${settings.periodicNotesPath}/${year}/${periodType}`;
    value = date.format('YYYY-[Q]Q');
  } else if (periodType === YEARLY) {
    folder = `${settings.periodicNotesPath}/${year}`;
    value = year;
  }

  file = `${folder}/${value}.md`;
  templateFile = settings.usePeriodicAdvanced
    ? settings[
        `periodicNotesTemplateFilePath${periodType}` as PeriodicNotesTemplateFilePath
      ] || `${settings.periodicNotesPath}/Templates/${periodType}.md`
    : `${settings.periodicNotesPath}/Templates/${periodType}.md`;
  await createFile(app, {
    locale,
    templateFile,
    folder,
    file,
    newLeaf,
  });
}