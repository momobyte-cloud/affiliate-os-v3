import JSZip from 'jszip';

export interface BundleExportInput {
  campaignName: string;
  aspectRatio: string;
  captionText: string;
  scriptLines: string[];
  canvasDataUrl: string;
}

function generateSrtContent(lines: string[]): string {
  let currentSec = 0;
  return lines
    .map((line, idx) => {
      const duration = Math.max(3, Math.ceil(line.split(' ').length / 2.4));
      const start = formatSrtTime(currentSec);
      const end = formatSrtTime(currentSec + duration);
      currentSec += duration;
      return `${idx + 1}\n${start} --> ${end}\n${line.trim()}\n`;
    })
    .join('\n');
}

function formatSrtTime(totalSeconds: number): string {
  const hrs = String(Math.floor(totalSeconds / 3600)).padStart(2, '0');
  const mins = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, '0');
  const secs = String(Math.floor(totalSeconds % 60)).padStart(2, '0');
  return `${hrs}:${mins}:${secs},000`;
}

export async function exportCampaignZipBundle(input: BundleExportInput): Promise<void> {
  const zip = new JSZip();
  const safeSlug = input.campaignName.toLowerCase().replace(/[^a-z0-9]+/g, '-');

  const base64Img = input.canvasDataUrl.split(',')[1];
  if (base64Img) {
    zip.file(`01_visual_mockup_${input.aspectRatio.replace(':', 'x')}.png`, base64Img, { base64: true });
  }

  zip.file('02_subtitles_auto.srt', generateSrtContent(input.scriptLines));
  zip.file('03_caption_and_link.txt', input.captionText);
  zip.file(
    'campaign_manifest.json',
    JSON.stringify(
      {
        generator: 'CREATORFORGE STUDIO v3.0 (cfs-affiliate-os)',
        exported_at: new Date().toISOString(),
        aspect_ratio: input.aspectRatio,
        total_scenes: input.scriptLines.length
      },
      null,
      2
    )
  );

  const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${safeSlug || 'creatorforge-campaign'}.zip`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
