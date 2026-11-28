<script>
  import { accept, app } from '../config/app.js';
  import { translate } from '../stores/locale.js';
  let { onselect } = $props();
  let input = $state();
  let dragging = $state(false);

  function paste(event) {
    const clipboard = event.clipboardData;
    const image = Array.from(clipboard?.files ?? []).find(file => file.type.startsWith('image/'))
      ?? Array.from(clipboard?.items ?? []).find(item => item.kind === 'file' && item.type.startsWith('image/'))?.getAsFile();
    if (!image) return;
    event.preventDefault();
    const extension = Object.keys(app.formats).find(key => app.formats[key] === image.type);
    const normalized = extension
      ? new File([image], 'clipboard.' + extension, { type: image.type })
      : image;
    select(normalized);
  }

  function select(file) {
    if (file) onselect(file);
  }
</script>

<svelte:window onpaste={paste} />

<section class:dragging class="upload" aria-labelledby="upload-title"
  ondragover={event => { event.preventDefault(); dragging = true; }}
  ondragleave={event => { if (!event.currentTarget.contains(event.relatedTarget)) dragging = false; }}
  ondrop={event => { event.preventDefault(); dragging = false; select(event.dataTransfer.files[0]); }}>
  <div class="upload-icon">
    <svg aria-hidden="true" viewBox="0 0 40 40">
      <path d="M8 25v8h24v-8M20 27V8m-7 7 7-7 7 7" />
    </svg>
  </div>
  <h1 id="upload-title">{$translate('upload.title')}</h1>
  <p>{$translate('upload.hint')}</p>
  <input bind:this={input} hidden type="file" {accept}
    onchange={event => { select(event.currentTarget.files[0]); event.currentTarget.value = ''; }} />
  <button class="primary" type="button" onclick={() => input.click()}>{$translate('upload.button')}</button>
  <small>{$translate('upload.limits', { size: app.maxBytes / 1024 ** 2 })}</small>
</section>
