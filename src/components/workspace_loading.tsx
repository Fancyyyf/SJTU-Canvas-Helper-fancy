import { Box, CircularProgress } from "@mui/material";

export default function WorkspaceLoading() {
  return <Box role="status" aria-label="正在加载页面" sx={{ minHeight: "60vh", display: "grid", placeItems: "center" }}>
    <CircularProgress size={28} />
  </Box>;
}
