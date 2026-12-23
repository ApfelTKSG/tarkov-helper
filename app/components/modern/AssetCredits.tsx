import type { ReactNode } from 'react';

function CreditLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a className="ui-link underline" href={href} target="_blank" rel="noreferrer">
      {children}
    </a>
  );
}

export default function AssetCredits() {
  return (
    <section
      aria-labelledby="asset-credits-heading"
      className="space-y-3 rounded border border-[var(--ui-line)] p-4"
    >
      <h2 id="asset-credits-heading" className="font-semibold">
        素材の出典とライセンス
      </h2>
      <dl className="space-y-3 text-sm">
        <div>
          <dt className="font-medium">ゲームデータ</dt>
          <dd className="text-[var(--ui-muted)]">
            タスク、トレーダー、アイテムなどのデータは The Hideout の{' '}
            <CreditLink href="https://json.tarkov.dev/endpoints">tarkov.dev JSON API</CreditLink>
            から取得しています。タスクの解放条件やストーリーの補足データには{' '}
            <CreditLink href="https://github.com/tarkovtracker-org/tarkov-data-overlay">
              TarkovTracker.org の tarkov-data-overlay（MIT）
            </CreditLink>
            を使用しています。
          </dd>
        </div>
        <div>
          <dt className="font-medium">インタラクティブマップ</dt>
          <dd className="text-[var(--ui-muted)]">
            SVGマップは Shebuka と Escape from Tarkov SVG Maps Project の貢献者による作品です。{' '}
            <CreditLink href="https://github.com/the-hideout/tarkov-dev-svg-maps">
              原本・利用条件
            </CreditLink>{' '}
            ·{' '}
            <CreditLink href="https://creativecommons.org/licenses/by-nc-sa/4.0/deed.ja">
              CC BY-NC-SA 4.0
            </CreditLink>
            。選択した階層に応じて表示・透明度・描画順を変更し、変更した地図素材にも同じライセンスを適用します。
          </dd>
          <dd className="mt-1 text-[var(--ui-muted)]">
            画像タイルの作者は、Customs・Reserve が Shebuka、The Lab・The Labyrinth が
            tarkov.dev、Icebreaker が{' '}
            <CreditLink href="https://tarkovbot.eu/">TarkovBOT.eu</CreditLink>
            です。ブラウザが tarkov.dev の画像サーバーから読み込みます。{' '}
            <CreditLink href="https://github.com/the-hideout/tarkov-dev/blob/main/src/data/maps.json">
              作者と配信元の記録
            </CreditLink>
            。画像タイルの公開再利用条件は未確認です。
          </dd>
        </div>
        <div>
          <dt className="font-medium">ゲーム由来の画像</dt>
          <dd className="text-[var(--ui-muted)]">
            トレーダー画像、アイテムアイコン、PMCレベルのバッジは tarkov.dev
            の画像サーバーから、マップ選択のサムネイルは RatScannerData
            から、ブラウザが直接読み込みます。{' '}
            <CreditLink href="https://github.com/RatScanner/RatScannerData/blob/1bfbdafd70400bb7ead707e55ff75d7689399b4b/THIRD_PARTY_NOTICES.md">
              RatScannerData の第三者素材通知
            </CreditLink>
          </dd>
          <dd className="mt-1 text-[var(--ui-muted)]">
            BEAR・USEC は{' '}
            <CreditLink href="https://github.com/tarkovtracker-org/TarkovTracker/tree/main/public/img/factions">
              TarkovTracker
            </CreditLink>
            、章アイコンは{' '}
            <CreditLink href="https://github.com/szepiz/tarkov-questing-companion/tree/a7ad1b865a9e8b85c7f2a624a28993c6e2838683/images">
              Tarkov Questing Companion
            </CreditLink>
            から取得した画像をアプリに同梱しています。
          </dd>
          <dd className="mt-1 text-[var(--ui-muted)]">
            ゲーム由来の画像 © Battlestate Games
            および各権利者。これらの画像のアプリでの利用許諾は未確認です。
          </dd>
        </div>
        <div>
          <dt className="font-medium">Tarkov Helper</dt>
          <dd className="text-[var(--ui-muted)]">
            Battlestate Games から独立した非公式のファンツールです。アプリのソースコードは{' '}
            <CreditLink href="https://github.com/ApfelTKSG/tarkov-helper/blob/main/LICENSE">
              GNU GPL v3.0 以降
            </CreditLink>
            で公開しています。
          </dd>
        </div>
      </dl>
    </section>
  );
}
