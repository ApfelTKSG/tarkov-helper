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
          <dt className="font-medium">SVGマップ</dt>
          <dd className="text-[var(--ui-muted)]">
            Shebuka および Escape from Tarkov SVG Maps Project の貢献者。{' '}
            <CreditLink href="https://github.com/the-hideout/tarkov-dev-svg-maps">
              原本・利用条件
            </CreditLink>{' '}
            ·{' '}
            <CreditLink href="https://creativecommons.org/licenses/by-nc-sa/4.0/deed.ja">
              CC BY-NC-SA 4.0
            </CreditLink>
            。階層に応じて表示・透明度・描画順を変更しています。変更した地図素材にも同じライセンスを適用します。
          </dd>
        </div>
        <div>
          <dt className="font-medium">マップの画像タイル</dt>
          <dd className="text-[var(--ui-muted)]">
            Customs・Reserve は Shebuka、The Lab・The Labyrinth は tarkov.dev、Icebreaker は{' '}
            <CreditLink href="https://tarkovbot.eu/">TarkovBOT.eu</CreditLink>
            。いずれも tarkov.dev 配信。{' '}
            <CreditLink href="https://github.com/the-hideout/tarkov-dev/blob/main/src/data/maps.json">
              作者と配信元の記録
            </CreditLink>
            。画像タイルの公開再利用条件は未確認です。
          </dd>
        </div>
        <div>
          <dt className="font-medium">マップ選択のサムネイル</dt>
          <dd className="text-[var(--ui-muted)]">
            ゲーム内のバナー画像。{' '}
            <CreditLink href="https://github.com/RatScanner/RatScannerData/blob/1bfbdafd70400bb7ead707e55ff75d7689399b4b/THIRD_PARTY_NOTICES.md">
              RatScannerData の第三者素材通知
            </CreditLink>
          </dd>
        </div>
        <div>
          <dt className="font-medium">トレーダー画像・アイテムアイコン・PMCレベルのバッジ</dt>
          <dd className="text-[var(--ui-muted)]">
            <CreditLink href="https://tarkov.dev/about">tarkov.dev</CreditLink>
            のデータと画像配信を利用しています。
          </dd>
        </div>
        <div>
          <dt className="font-medium">陣営マーク・ストーリー章アイコン</dt>
          <dd className="text-[var(--ui-muted)]">
            BEAR・USEC は{' '}
            <CreditLink href="https://github.com/tarkovtracker-org/TarkovTracker/tree/main/public/img/factions">
              TarkovTracker
            </CreditLink>
            、章アイコンは{' '}
            <CreditLink href="https://github.com/szepiz/tarkov-questing-companion/tree/a7ad1b865a9e8b85c7f2a624a28993c6e2838683/images">
              Tarkov Questing Companion
            </CreditLink>
            が取得元です。
          </dd>
        </div>
      </dl>
      <p className="text-sm text-[var(--ui-muted)]">
        ゲーム由来の画像 © Battlestate Games
        および各権利者。これらの画像のアプリでの利用許諾は未確認です。 Tarkov Helper
        は非公式のファンツールです。
      </p>
    </section>
  );
}
