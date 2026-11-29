<script>
  import { translate } from '../stores/locale.js';
  import { languages } from '../stores/dictionaries.js';
  import { groups, preferences, reset, update } from '../stores/preferences.js';
  import { prefixPattern } from '../config/geogebra.js';

  let { open, onclose } = $props();
  let panel = $state();
  const automaticFields = new Set(['blur', 'sensitivity', 'low', 'high']);
  $effect(() => {
    if (open && !panel.open) panel.showModal();
    if (!open && panel.open) panel.close();
  });

  function setNumber(event, key) {
    const input = event.currentTarget;
    update(key, input.valueAsNumber);
    input.value = $preferences[key];
  }

  function setPrefix(event) {
    const input = event.currentTarget;
    if (!input.checkValidity()) {
      input.reportValidity();
      input.value = $preferences.prefix;
      return;
    }
    update('prefix', input.value);
  }
</script>

<dialog bind:this={panel} onclose={onclose} aria-labelledby="settings-title">
  <header class="panel-header">
    <h2 id="settings-title">{$translate('settings.title')}</h2>
    <form method="dialog">
      <button class="icon-button" aria-label={$translate('settings.close')}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg>
      </button>
    </form>
  </header>
  <div class="settings-content">
    <fieldset>
      <legend>{$translate('settings.appearance')}</legend>
      <label>
        {$translate('settings.theme')}
        <select value={$preferences.theme} onchange={event => update('theme', event.currentTarget.value)}>
          <option value="plexus">{$translate('settings.plexus')}</option>
          <option value="solitude">{$translate('settings.solitude')}</option>
        </select>
      </label>
      <label>
        {$translate('settings.brightness')}
        <select value={$preferences.mode} onchange={event => update('mode', event.currentTarget.value)}>
          <option value="dark">{$translate('settings.dark')}</option>
          <option value="light">{$translate('settings.light')}</option>
        </select>
      </label>
      <label>
        {$translate('settings.language')}
        <select value={$preferences.language} onchange={event => update('language', event.currentTarget.value)}>
          {#each languages as language (language.id)}
            <option value={language.id}>{language.name}</option>
          {/each}
        </select>
      </label>
    </fieldset>
    {#each Object.entries(groups) as [group, fields] (group)}
      <fieldset>
        <legend>{$translate('settings.' + group)}</legend>
        {#each Object.entries(fields) as [key, field] (key)}
          <div class="field">
            <label for={'field-' + key}>{$translate('fields.' + key + '.label')}</label>
            {#if Array.isArray(field)}
              <input id={'field-' + key} type="number" min={field[1]} max={field[2]} step={field[3]}
                disabled={$preferences.auto && automaticFields.has(key)}
                value={$preferences[key]} onchange={event => setNumber(event, key)} aria-describedby={'help-' + key} />
            {:else if typeof field === 'boolean'}
              <input id={'field-' + key} type="checkbox" checked={$preferences[key]}
                onchange={event => update(key, event.currentTarget.checked)} aria-describedby={'help-' + key} />
            {:else}
              <input id={'field-' + key} type="text" required maxlength="12" pattern={prefixPattern.source}
                value={$preferences[key]} onchange={setPrefix} aria-describedby={'help-' + key} />
            {/if}
            <small id={'help-' + key}>{$translate('fields.' + key + '.help')}</small>
          </div>
        {/each}
      </fieldset>
    {/each}
    <button type="button" onclick={reset}>{$translate('settings.reset')}</button>
  </div>
</dialog>
