import { MSDocRenderer, VideoRenderer, type DocRenderer, type DocRendererProps } from "@cyntler/react-doc-viewer";
import { lazy, Suspense, type ComponentType } from "react";
import { CODE_LIKE_EXTENSIONS } from "../lib/constants";
import WorkspaceLoading from "./workspace_loading";

function lazyRenderer(
  load: () => Promise<{ default: ComponentType<DocRendererProps> }>,
  fileTypes: string[],
  weight = 1,
): DocRenderer {
  const Renderer = lazy(load);
  const DeferredRenderer: DocRenderer = (props) => (
    <Suspense fallback={<WorkspaceLoading />}>
      <Renderer {...props} />
    </Suspense>
  );
  DeferredRenderer.fileTypes = fileTypes;
  DeferredRenderer.weight = weight;
  return DeferredRenderer;
}

const PdfRenderer = lazyRenderer(() => import("./pdf_renderer"), ["pdf"]);
const CsvRenderer = lazyRenderer(() => import("./csv_renderer"), ["csv"]);
const MovRenderer = lazyRenderer(() => import("./mov_renderer"), ["mov", "qt", "video/quicktime", "video/mov", "mp4", "m4v"]);
const CodeRenderer = lazyRenderer(() => import("./code_renderer"), CODE_LIKE_EXTENSIONS);
const DocxRenderer = lazyRenderer(() => import("./docx_renderer"), ["docx"]);
const ImageRenderer = lazyRenderer(() => import("./img_renderer"), ["svg", "ico", "avif", "webp", "jpeg", "jpg", "png", "gif", "bmp", "tiff"]);
const MarkdownRenderer = lazyRenderer(() => import("./markdown_renderer"), ["md"], 2);
const ArchiveRenderer = lazyRenderer(() => import("./archive_renderer"), ["zip", "rar", "tar", "7z", "gz"]);
const JupiterNotebookRenderer = lazyRenderer(() => import("./ipynb_renderer"), ["ipynb"]);
const XlsxRenderer = lazyRenderer(() => import("./xlsx_renderer"), ["xlsx", "xls"]);
const AudioRenderer = lazyRenderer(() => import("./audio_renderer"), ["mp3", "ogg", "wav", "flac", "aac", "m4a", "wma"]);

export const BasicRenderers = [PdfRenderer, CsvRenderer, MovRenderer, VideoRenderer, MSDocRenderer,
    CodeRenderer, DocxRenderer, ImageRenderer, MarkdownRenderer, ArchiveRenderer, JupiterNotebookRenderer, XlsxRenderer,
    AudioRenderer,
]

export const ArchiveSupportedRenderers = [PdfRenderer, CsvRenderer, MovRenderer, VideoRenderer,
    XlsxRenderer, CodeRenderer, DocxRenderer, ImageRenderer, MarkdownRenderer, ArchiveRenderer, JupiterNotebookRenderer,
    AudioRenderer,
]
