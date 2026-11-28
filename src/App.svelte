<script>
  import { onDestroy, tick } from 'svelte';
  import { app } from './config/app.js';
  import { translate } from './stores/locale.js';
  import { preferences } from './stores/preferences.js';
  import { startProcessing } from './services/processing.js';
  import Upload from './components/Upload.svelte';
  import Settings from './components/Settings.svelte';
  import Loading from './components/Loading.svelte';
  import Results from './components/Results.svelte';

  let settingsOpen = $state(false);
  let settingsButton = $state();
  let main = $state();
  let stage = $state('');
  let result = $state(null);
  let error = $state('');
  let original = $state('');
  let source;
  let stop;
  let sequence = 0;

  function focusMain() {
    tick().then(() => {
      main?.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    });
  }

  function cancel() {
    sequence++;
    stop?.();
    stop = undefined;
    stage = '';
    focusMain();
  }

  function clear() {
    cancel();
    if (original) URL.revokeObjectURL(original);
    original = '';
    result = null;
    source = undefined;
    error = '';
  }

  function process(file) {
    const current = ++sequence;
    stop?.();
    stage = 'decode';
    error = '';
    focusMain();
    try {
      stop = startProcessing(file, $preferences, message => {
        if (current !== sequence) return;
        if (message.stage) {
          stage = message.stage;
          return;
        }
        stage = '';
        stop = undefined;
        if (message.error) error = message.error;
        if (message.result) {
          if (file !== source) {
            if (original) URL.revokeObjectURL(original);
            original = URL.createObjectURL(file);
            source = file;
          }
          result = message.result;
        }
        focusMain();
      });
    } catch (cause) {
      console.error(cause);
      stage = '';
      error = 'worker';
    }
  }

  onDestroy(() => {
    stop?.();
    if (original) URL.revokeObjectURL(original);
  });
</script>

<svelte:head>
  <title>{$translate('app.name')}</title>
  <meta name="description" content={$translate('app.description')} />
</svelte:head>

{#if stage}
  <main class="stage" bind:this={main} tabindex="-1">
    <Loading {stage} oncancel={cancel} />
  </main>
{:else}
  <header class="brand">
    <img src="/mark.svg" alt="" width="30" height="30" />
    <span>{$translate('app.name')}</span>
  </header>
  <main class:workspace={result} class="stage" bind:this={main} tabindex="-1">
    {#if error}
      <p class="notice" role="alert">
        {$translate('errors.' + error, { size: app.maxBytes / 1024 ** 2, pixels: app.maxPixels / 1e6 })}
      </p>
    {/if}
    {#if result}
      {#key result}
        <Results {result} {original} onanother={clear} onreprocess={() => process(source)} />
      {/key}
    {:else}
      <Upload onselect={process} />
    {/if}
  </main>
  <footer class="status">
    <span><i aria-hidden="true"></i>{$translate('app.privacy')}</span>
    <span>{$translate('app.format')}</span>
  </footer>
  <button bind:this={settingsButton} class="settings-button" type="button" aria-haspopup="dialog"
    onclick={() => settingsOpen = true}>
    <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h16M8 3v6m8 0v6m-6 0v6" /></svg>
    {$translate('settings.title')}
  </button>
{/if}
<Settings open={settingsOpen} onclose={() => { settingsOpen = false; settingsButton?.focus(); }} />
