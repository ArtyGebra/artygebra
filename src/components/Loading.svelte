<script>
  import { translate } from '../stores/locale.js';
  let { stage, oncancel } = $props();
  const stages = ['decode', 'edges', 'contours', 'regions', 'tiles', 'geometry', 'script'];
</script>

<section class="loading" aria-labelledby="loading-title">
  <h1 id="loading-title">{$translate('loading.title')}</h1>
  <div role="status">
    <small>{$translate('loading.stage', { current: stages.indexOf(stage) + 1, total: stages.length })}</small>
    <p>{$translate('stages.' + stage)}</p>
  </div>
  <progress aria-label={$translate('loading.title')}></progress>
  <button type="button" onclick={oncancel}>{$translate('loading.cancel')}</button>
</section>
