<script>
  import { translate } from '../stores/locale.js';
  let { result } = $props();
  let canvas = $state();

  $effect(() => {
    if (!canvas) return;
    const { tiles, width, height } = result;
    const context = canvas.getContext('2d');
    context.fillStyle = '#f0eee8';
    context.fillRect(0, 0, width, height);
    context.lineWidth = 0.55;
    context.strokeStyle = '#2b2b29';
    for (const { vertices, edge, type } of tiles) {
      context.beginPath();
      context.moveTo(...vertices[0]);
      for (const vertex of vertices.slice(1)) context.lineTo(...vertex);
      context.closePath();
      context.fillStyle = edge ? '#2d2d2d' : type === 0 ? '#b9b9b9' : '#848484';
      context.fill();
      context.stroke();
    }
  });
</script>

<canvas bind:this={canvas} width={result.width} height={result.height} aria-label={$translate('results.preview')}></canvas>
