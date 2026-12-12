# 規格規則サービス

[English](README.md) | [简体中文](README.zh-CN.md) | [繁體中文](README.zh-TW.md) | 日本語

規格規則サービス（`lab-management-system-rules`）—— システムの位置づけ（1 行・未定）。

本リポジトリは『（書籍情報未定）』のケース（未定）の実行可能な配套プロジェクトであり、書籍コードブロックの **source of truth** です。

## クイックスタート

```bash
# node-service スタックに合わせて実際のコマンドに置き換えてください
npm install        # 依存関係のインストール
npm test           # 全量テスト（キーなし / Docker なし / オフラインで実行可）
npm run dev        # ローカル開発
npm run build      # 本番ビルド
```

## 機能特性

コア機能を特性ごとに箇条書きで記述します（`docs/functions/function-tree.md` 参照）。

## 技術スタック

| 技術 | バージョン |
| :--- | :--- |
| __STACK_DESC_LINE__ | |

> 依存バージョンは `version-lock.json` の `version_lock` と一致しており、lock 外のライブラリは導入しません。

## 配套書籍および章マッピング

| 章 | テーマ | 対応ソースファイル |
| :--- | :--- | :--- |
| （未定） | | |

## クイックリンク

- [CLAUDE.md](CLAUDE.md) —— 開発規約とコーディング規範
- [システムアーキテクチャ](docs/ARCHITECTURE.md) —— 構造 / 境界 / データフロー / 意思決定
- [機能仕様](docs/functions/function-tree.md) —— 機能名・説明・受入基準
- [今後の開発計画](PLAN.md) —— TODO とイテレーション方針
- [更新履歴](CHANGELOG.md) —— バージョン変更記録
