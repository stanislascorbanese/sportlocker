'use client'

import { useEffect, useState } from 'react'
import QRCode from 'qrcode'

import type { Lang } from '../../../lib/lang'
import { distributorsStrings } from '../../../lib/i18n/distributors'

/**
 * Le QR code de la borne, dessiné dans le navigateur à partir de l'adresse
 * que renvoie l'API (avec le secret). Rien n'est envoyé nulle part : la lib
 * encode localement, l'image est une data URL.
 *
 * L'impression ouvre la boîte de dialogue du navigateur sur cette seule
 * image, en grand : c'est ce qu'on colle sur la machine, sous le code.
 */
export function QrBorne({ url, serialNumber, lang }: { url: string; serialNumber: string; lang: Lang }) {
  const t = distributorsStrings(lang)
  const [dataUrl, setDataUrl] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    let annule = false
    QRCode.toDataURL(url, { width: 640, margin: 2, errorCorrectionLevel: 'M' })
      .then((d) => { if (!annule) setDataUrl(d) })
      .catch(() => { if (!annule) setDataUrl(null) })
    return () => { annule = true }
  }, [url])

  function imprimer() {
    if (!dataUrl) return
    const w = window.open('', '_blank', 'width=720,height=900')
    if (!w) return
    w.document.write(`<!doctype html><html><head><title>${serialNumber}</title>
      <style>body{margin:0;display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:100vh;font-family:sans-serif}
      img{width:70vmin;height:70vmin}p{font-size:28px;font-weight:700;letter-spacing:.08em;margin:24px 0 0}</style></head>
      <body><img src="${dataUrl}" alt=""><p>${serialNumber.replace(/[<>&]/g, '')}</p>
      <script>window.onload=function(){window.print()}</script></body></html>`)
    w.document.close()
  }

  async function copier() {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch { /* presse-papiers refusé : l'adresse reste lisible à côté */ }
  }

  return (
    <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-start">
      <div className="shrink-0 rounded-lg bg-white p-2">
        {dataUrl
          ? <img src={dataUrl} alt={`QR ${serialNumber}`} width={176} height={176} className="block h-44 w-44" />
          : <div className="h-44 w-44 animate-pulse rounded bg-gray-200" />}
      </div>
      <div className="min-w-0 space-y-3">
        <p className="break-all font-mono text-[12px] text-white/70">{url}</p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={imprimer}
            disabled={!dataUrl}
            className="rounded-lg bg-emerald-500 px-3 py-1.5 text-sm font-medium text-navy-900 transition hover:bg-emerald-400 disabled:opacity-50"
          >
            {t.qrPrint}
          </button>
          <button
            type="button"
            onClick={copier}
            className="rounded-lg border border-white/15 px-3 py-1.5 text-sm text-white/70 transition hover:border-white/30 hover:text-white"
          >
            {copied ? t.qrCopied : t.qrCopy}
          </button>
        </div>
      </div>
    </div>
  )
}
