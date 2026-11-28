<script>
  import { translate } from '../stores/locale.js';
  import { preferences } from '../stores/preferences.js';
  import { downloadScript } from '../services/export.js';
  import Preview from './Preview.svelte';

  let { result, original, onanother, onreprocess } = $props();
  let copyStatus = $state('');
  let error = $state('');

  async function copy() {
    error = '';
    try {
      await navigator.clipboard.writeText(result.script);
      copyStatus = 'copied';
    } catch {
      error = 'clipboard';
    }
  }

  function download() {
    error = '';
    try {
      downloadScript(result.script);
    } catch {
      error = 'export';
    }
  }

  function format(key, value) {
    const formatter = new Intl.NumberFormat($preferences.language, { maximumFractionDigits: 1 });
    if (key === 'duration') return $translate('stats.ms', { value: formatter.format(value) });
    if (key === 'bytes') return $translate('stats.kb', { value: formatter.format(value / 1000) });
    return formatter.format(value);
  }
</script>

<section class="results" aria-labelledby="results-title">
  <div class="result-header">
    <h1 id="results-title">{$translate('results.title')}</h1>
    <div class="actions">
      <button type="button" onclick={onreprocess}>{$translate('results.reprocess')}</button>
      <button type="button" onclick={onanother}>{$translate('results.another')}</button>
    </div>
  </div>
  <div class="comparison">
    <figure>
      <figcaption>{$translate('results.original')}</figcaption>
      <div class="image-frame"><img src={original} alt={$translate('results.original')} /></div>
    </figure>
    <figure>
      <figcaption>{$translate('results.preview')}</figcaption>
      <div class="image-frame"><Preview {result} /></div>
    </figure>
  </div>
  <dl class="stats">
    {#each Object.entries(result.stats) as [key, value] (key)}
      <div><dt>{$translate('stats.' + key)}</dt><dd>{format(key, value)}</dd></div>
    {/each}
  </dl>
  {#if result.tuned}
    <p class="automatic-summary" role="status">{$translate('results.automatic', result.tuned)}</p>
  {/if}
  {#each result.warnings as warning (warning.key)}
    <p class="notice" role="status">{$translate('warnings.' + warning.key, warning)}</p>
  {/each}
  <section class="script" aria-labelledby="script-title">
    <h2 id="script-title">{$translate('results.script')}</h2>
    <p>{$translate('results.instructions')}</p>
    <textarea readonly aria-labelledby="script-title" value={result.script} spellcheck="false"></textarea>
    <div class="actions">
      <button type="button" class="primary" onclick={copy}>{$translate('results.copy')}</button>
      <button type="button" onclick={download}>{$translate('results.export')}</button>
      <span role="status">{copyStatus ? $translate('results.' + copyStatus) : ''}</span>
    </div>
    {#if error}<p class="notice" role="alert">{$translate('errors.' + error)}</p>{/if}
  </section>
</section>
