import { useRef } from 'react'
import { usePortfolio } from '../../hooks/usePortfolio'
import {
  INPUT_CLASS,
  LABEL_CLASS,
  TEXTAREA_CLASS,
  compressImageToDataUrl,
} from './adminShared'

interface IdentityTabProps {
  onFlash: (ok: boolean, text: string) => void
}

export function IdentityTab({ onFlash }: IdentityTabProps) {
  const { config, updateConfig } = usePortfolio()
  const portraitFileRef = useRef<HTMLInputElement | null>(null)

  const handlePortraitUpload = async (file: File | undefined) => {
    if (!file) return
    try {
      const dataUrl = await compressImageToDataUrl(file)
      updateConfig((prev) => ({
        ...prev,
        owner: { ...prev.owner, portraitUrl: dataUrl },
      }))
      onFlash(true, 'Portrait updated and compressed for fast loading.')
    } catch {
      onFlash(false, 'Failed to process image file.')
    }
  }

  return (
    <div className="space-y-6">
      <section className="rounded-[12px] bg-[#141413] p-5 sm:p-6">
        <h2 className="text-lg font-medium tracking-[-0.02em]">Profile &amp; Portrait</h2>
        <p className="mt-1 text-xs text-[#8C8C88]">
          Controls the intro wordmark, About page, portrait photo, and metadata.
        </p>

        {/* Portrait Uploader */}
        <div className="mt-5 flex flex-col gap-4 rounded-[10px] border border-white/8 bg-[#0E0E0D] p-4 sm:flex-row sm:items-center">
          <div className="h-24 w-20 shrink-0 overflow-hidden rounded-md bg-[#161616]">
            <img
              src={config.owner.portraitUrl}
              alt={config.owner.fullName}
              className="h-full w-full object-cover object-top"
            />
          </div>
          <div className="min-w-0 flex-1 space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={portraitFileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handlePortraitUpload(e.target.files?.[0])}
              />
              <button
                type="button"
                onClick={() => portraitFileRef.current?.click()}
                className="font-mono-clean min-h-[40px] cursor-pointer rounded-[7px] border border-white/15 bg-[#161616] px-3.5 text-xs text-[#F2F2F0] transition-colors hover:border-white/30"
              >
                Upload photo
              </button>
              <button
                type="button"
                onClick={() =>
                  updateConfig((p) => ({
                    ...p,
                    owner: { ...p.owner, portraitUrl: '/portrait-photo.jpg' },
                  }))
                }
                className="font-mono-clean min-h-[40px] cursor-pointer px-2 text-xs text-[#8C8C88] hover:text-[#F2F2F0]"
              >
                Use default
              </button>
            </div>
            <input
              type="text"
              value={config.owner.portraitUrl}
              onChange={(e) =>
                updateConfig((p) => ({
                  ...p,
                  owner: { ...p.owner, portraitUrl: e.target.value },
                }))
              }
              placeholder="/portrait-photo.jpg or https://..."
              className={INPUT_CLASS}
            />
          </div>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <label className={LABEL_CLASS}>Full Name</label>
            <input
              type="text"
              value={config.owner.fullName}
              onChange={(e) =>
                updateConfig((p) => ({
                  ...p,
                  owner: { ...p.owner, fullName: e.target.value },
                }))
              }
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label className={LABEL_CLASS}>Short Handle / Domain</label>
            <input
              type="text"
              value={config.owner.shortHandle}
              onChange={(e) =>
                updateConfig((p) => ({
                  ...p,
                  owner: { ...p.owner, shortHandle: e.target.value },
                }))
              }
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label className={LABEL_CLASS}>Intro Wordmark Line 1</label>
            <input
              type="text"
              value={config.owner.wordmarkLine1}
              onChange={(e) =>
                updateConfig((p) => ({
                  ...p,
                  owner: { ...p.owner, wordmarkLine1: e.target.value },
                }))
              }
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label className={LABEL_CLASS}>Intro Wordmark Line 2</label>
            <input
              type="text"
              value={config.owner.wordmarkLine2}
              onChange={(e) =>
                updateConfig((p) => ({
                  ...p,
                  owner: { ...p.owner, wordmarkLine2: e.target.value },
                }))
              }
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label className={LABEL_CLASS}>Location</label>
            <input
              type="text"
              value={config.owner.location}
              onChange={(e) =>
                updateConfig((p) => ({
                  ...p,
                  owner: { ...p.owner, location: e.target.value },
                }))
              }
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label className={LABEL_CLASS}>Studio / Venture Name</label>
            <input
              type="text"
              value={config.owner.studio}
              onChange={(e) =>
                updateConfig((p) => ({
                  ...p,
                  owner: { ...p.owner, studio: e.target.value },
                }))
              }
              className={INPUT_CLASS}
            />
          </div>
        </div>

        <div className="mt-4 space-y-4">
          <div>
            <label className={LABEL_CLASS}>About Bio (Paragraph 1)</label>
            <textarea
              rows={3}
              value={config.owner.bioPrimary}
              onChange={(e) =>
                updateConfig((p) => ({
                  ...p,
                  owner: { ...p.owner, bioPrimary: e.target.value },
                }))
              }
              className={TEXTAREA_CLASS}
            />
          </div>
          <div>
            <label className={LABEL_CLASS}>About Bio (Paragraph 2)</label>
            <textarea
              rows={2}
              value={config.owner.bioSecondary}
              onChange={(e) =>
                updateConfig((p) => ({
                  ...p,
                  owner: { ...p.owner, bioSecondary: e.target.value },
                }))
              }
              className={TEXTAREA_CLASS}
            />
          </div>
        </div>
      </section>

      <section className="rounded-[12px] bg-[#141413] p-5 sm:p-6">
        <h2 className="text-lg font-medium tracking-[-0.02em]">Links &amp; Contact</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <label className={LABEL_CLASS}>Email</label>
            <input
              type="email"
              value={config.owner.email}
              onChange={(e) =>
                updateConfig((p) => ({
                  ...p,
                  owner: { ...p.owner, email: e.target.value },
                }))
              }
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label className={LABEL_CLASS}>GitHub Username (Live Graph)</label>
            <input
              type="text"
              value={config.owner.githubHandle}
              onChange={(e) => {
                const handle = e.target.value.replace(/^@/, '')
                updateConfig((p) => ({
                  ...p,
                  owner: {
                    ...p.owner,
                    githubHandle: handle,
                    githubUrl: `https://github.com/${handle}`,
                  },
                }))
              }}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label className={LABEL_CLASS}>GitHub URL</label>
            <input
              type="url"
              value={config.owner.githubUrl}
              onChange={(e) =>
                updateConfig((p) => ({
                  ...p,
                  owner: { ...p.owner, githubUrl: e.target.value },
                }))
              }
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label className={LABEL_CLASS}>LinkedIn URL</label>
            <input
              type="url"
              value={config.owner.linkedinUrl}
              onChange={(e) =>
                updateConfig((p) => ({
                  ...p,
                  owner: { ...p.owner, linkedinUrl: e.target.value },
                }))
              }
              className={INPUT_CLASS}
            />
          </div>
        </div>
        <div className="mt-4">
          <label className={LABEL_CLASS}>Contact Page Intro</label>
          <textarea
            rows={2}
            value={config.owner.contactIntro}
            onChange={(e) =>
              updateConfig((p) => ({
                ...p,
                owner: { ...p.owner, contactIntro: e.target.value },
              }))
            }
            className={TEXTAREA_CLASS}
          />
        </div>
      </section>
    </div>
  )
}
