import {
  Box,
  Button,
  Chip,
  Grid,
  Paper,
  Stack,
  Typography,
} from "@mui/material";
import {
  AddCircleOutlineOutlined,
  FileDownloadOutlined,
  RestartAltRounded,
} from "@mui/icons-material";
import { CSVLink } from "react-csv";
import { Link } from "react-router-dom";

import Container from "@/components/Container/Container";
import Table from "@/components/Table/Table";
import PaginationControls from "@/components/Pagination";
import { FILTER_PAPER_SX, HEADER_OUTLINED_BTN_SX } from "./entityList.logic";

const EntityListPage = ({
  title,
  subtitle,
  totalCount,
  csvData,
  csvFilename,
  exportDisabled,
  extraHeaderActions,
  canAdd,
  addLabel,
  addTo = "add",
  addSmWidth = 178,
  statCards,
  stats,
  statsMb = 1.25,
  statIconRadius = "12px",
  filterTitle,
  filterDescription,
  onResetFilters,
  resetDisabled = false,
  resetLabel = "مسح الفلاتر",
  filterGridPt = 0.8,
  filtersContent,
  tableTitle,
  tableDescription,
  tableHeaderPx = { xs: 1.5, md: 1.9 },
  tableSubtitleSize = "9.5px",
  tableBodySx = { p: { xs: 0.7, md: 1 } },
  customTableContent = null,
  tableProps,
  pagination,
  page,
  onPageChange,
  limit,
  onLimitChange,
  paginationLabel,
  paginationPlacement = "inline",
  dialogs = null,
}) => (
  <Container>
    <Box
      dir="rtl"
      sx={{
        pb: 4,
        color: "var(--color-text)",

        "@media (prefers-reduced-motion: reduce)": {
          "&, & *": {
            transition: "none !important",
            animation: "none !important",
            transform: "none !important",
          },
        },
      }}
    >
      <Paper
        elevation={0}
        sx={{
          mb: 1.25,
          px: { xs: 1.7, sm: 2, md: 2.4 },
          py: { xs: 1.4, md: 1.6 },
          border: "1px solid rgba(36, 74, 112, 0.08)",
          borderRadius: "18px",
          background:
            "linear-gradient(135deg, rgba(255,252,247,0.98), rgba(251,240,216,0.42))",
          boxShadow: "0 10px 24px rgba(18,47,77,0.06)",
          transition:
            "transform 220ms ease, box-shadow 220ms ease, border-color 220ms ease",

          "&:hover": {
            transform: "translateY(-2px)",
            borderColor: "rgba(211,164,79,0.22)",
            boxShadow: "0 16px 34px rgba(18,47,77,0.10)",
          },
        }}
      >
        <Stack
          direction={{ xs: "column", sm: "row" }}
          alignItems={{ xs: "stretch", sm: "center" }}
          justifyContent="space-between"
          spacing={1.5}
        >
          <Box>
            <Stack direction="row" alignItems="center" spacing={0.8}>
              <Typography
                component="h1"
                sx={{
                  color: "var(--color-navy-deep)",
                  fontSize: { xs: "21px", md: "25px" },
                  fontWeight: 800,
                  lineHeight: 1.3,
                }}
              >
                {title}
              </Typography>

              <Chip
                label={totalCount}
                size="small"
                sx={{
                  height: 26,
                  color: "var(--color-gold-dark)",
                  backgroundColor: "var(--color-gold-soft)",
                  border: "1px solid rgba(211,164,79,0.24)",
                  fontSize: "10px",
                  fontWeight: 800,
                  "& .MuiChip-label": { px: 1 },
                }}
              />
            </Stack>

            <Typography
              sx={{
                mt: 0.45,
                color: "var(--color-muted)",
                fontSize: "11px",
                lineHeight: 1.6,
              }}
            >
              {subtitle}
            </Typography>
          </Box>

          <Stack
            direction={{ xs: "column", sm: "row" }}
            alignItems="center"
            justifyContent="flex-start"
            gap={1.25}
            sx={{
              width: { xs: "100%", sm: "auto" },
              flexShrink: 0,
            }}
          >
            <Box
              component={CSVLink}
              data={csvData}
              filename={csvFilename}
              sx={{
                width: { xs: "100%", sm: "auto" },
                display: "inline-flex",
                textDecoration: "none",
              }}
            >
              <Button
                disabled={exportDisabled}
                variant="outlined"
                startIcon={<FileDownloadOutlined />}
                sx={{
                  ...HEADER_OUTLINED_BTN_SX,
                  width: { xs: "100%", sm: 112 },
                }}
              >
                تصدير
              </Button>
            </Box>

            {extraHeaderActions}

            {canAdd && (
              <Button
                component={Link}
                to={addTo}
                variant="contained"
                startIcon={<AddCircleOutlineOutlined />}
                sx={{
                  width: { xs: "100%", sm: addSmWidth },
                  minHeight: 42,
                  px: 2,
                  borderRadius: "12px",
                  color: "var(--color-white)",
                  background:
                    "linear-gradient(135deg, var(--color-navy-light), var(--color-navy-dark))",
                  boxShadow: "0 9px 20px rgba(18, 47, 77, 0.16)",
                  transition:
                    "transform 180ms ease, box-shadow 180ms ease, background 180ms ease",
                  fontSize: "12px",
                  fontWeight: 800,
                  whiteSpace: "nowrap",
                  textTransform: "none",
                  "& .MuiButton-startIcon": {
                    marginLeft: "7px",
                    marginRight: 0,
                  },
                  "& svg": { fontSize: "19px" },
                  "&:hover": {
                    background:
                      "linear-gradient(135deg, var(--color-navy), var(--color-navy-deep))",
                    boxShadow: "0 12px 24px rgba(18, 47, 77, 0.21)",
                    transform: "translateY(-1px)",
                  },
                }}
              >
                {addLabel}
              </Button>
            )}
          </Stack>
        </Stack>
      </Paper>

      <Box
        sx={{
          mb: statsMb,
          display: "grid",
          gridTemplateColumns: {
            xs: "repeat(2, minmax(0, 1fr))",
            lg: "repeat(4, minmax(0, 1fr))",
          },
          gap: 1,
        }}
      >
        {statCards.map((card) => (
          <Paper
            key={card.key}
            elevation={0}
            sx={{
              p: 1.3,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 1.5,
              border: "1px solid rgba(36,74,112,0.08)",
              borderRadius: "18px",
              backgroundColor: "var(--color-cream)",
              boxShadow: "0 10px 24px rgba(18,47,77,0.055)",
              transition:
                "transform 200ms ease, box-shadow 200ms ease, border-color 200ms ease, background-color 200ms ease",

              "& .stats-card-icon": {
                transition:
                  "transform 220ms ease, box-shadow 220ms ease, background-color 220ms ease",
              },

              "&:hover": {
                transform: "translateY(-4px)",
                borderColor: "rgba(211,164,79,0.25)",
                backgroundColor: "var(--color-white)",
                boxShadow: "0 17px 32px rgba(18,47,77,0.11)",
              },

              "&:hover .stats-card-icon": {
                transform: "scale(1.08) rotate(-4deg)",
                backgroundColor: "rgba(242,215,146,0.58)",
                boxShadow: "0 8px 16px rgba(211,164,79,0.16)",
              },
            }}
          >
            <Box>
              <Typography
                sx={{
                  color: "var(--color-muted)",
                  fontSize: "11px",
                  fontWeight: 700,
                }}
              >
                {card.label}
              </Typography>

              <Typography
                sx={{
                  mt: 0.4,
                  color: "var(--color-navy-deep)",
                  fontSize: "21px",
                  fontWeight: 800,
                }}
              >
                {stats[card.key]}
              </Typography>
            </Box>

            <Box
              className="stats-card-icon"
              sx={{
                width: 40,
                height: 40,
                display: "grid",
                placeItems: "center",
                flexShrink: 0,
                color: "var(--color-gold-dark)",
                backgroundColor: "var(--color-gold-soft)",
                border: "1px solid rgba(211,164,79,0.22)",
                borderRadius: statIconRadius,
                "& svg": { fontSize: 21 },
              }}
            >
              {card.icon}
            </Box>
          </Paper>
        ))}
      </Box>

      <Paper elevation={0} sx={FILTER_PAPER_SX}>
        <Stack
          direction={{ xs: "column", sm: "row" }}
          alignItems={{ xs: "stretch", sm: "center" }}
          justifyContent="space-between"
          gap={1}
          sx={{ mb: 1.25 }}
        >
          <Box>
            <Typography
              sx={{
                color: "var(--color-navy-deep)",
                fontSize: "15px",
                fontWeight: 800,
                lineHeight: 1.35,
              }}
            >
              {filterTitle}
            </Typography>

            <Typography
              sx={{
                mt: 0.2,
                color: "var(--color-muted)",
                fontSize: "9.5px",
                lineHeight: 1.5,
              }}
            >
              {filterDescription}
            </Typography>
          </Box>

          {onResetFilters && (
            <Button
              type="button"
              disabled={resetDisabled}
              onClick={onResetFilters}
              variant="text"
              startIcon={<RestartAltRounded />}
              sx={{
                minHeight: 36,
                px: 1.25,
                alignSelf: { xs: "flex-start", sm: "center" },
                color: "var(--color-navy)",
                backgroundColor: "rgba(36,74,112,0.055)",
                border: "1px solid rgba(36,74,112,0.075)",
                borderRadius: "11px",
                fontSize: "10.5px",
                fontWeight: 800,
                whiteSpace: "nowrap",
                textTransform: "none",
                transition:
                  "transform 180ms ease, color 180ms ease, background-color 180ms ease, border-color 180ms ease",
                "& .MuiButton-startIcon": {
                  marginLeft: "6px",
                  marginRight: 0,
                },
                "&:hover": {
                  color: "var(--color-gold-dark)",
                  backgroundColor: "var(--color-gold-soft)",
                  borderColor: "rgba(211,164,79,0.24)",
                  transform: "translateY(-1px)",
                },
                "&.Mui-disabled": {
                  color: "rgba(126,135,145,0.45)",
                  backgroundColor: "rgba(36,74,112,0.025)",
                  borderColor: "rgba(36,74,112,0.045)",
                },
              }}
            >
              {resetLabel}
            </Button>
          )}
        </Stack>

        <Grid
          container
          spacing={{ xs: 1.5, md: 1.35 }}
          alignItems="center"
          sx={filterGridPt ? { pt: filterGridPt } : undefined}
        >
          {filtersContent}
        </Grid>
      </Paper>

      <Paper
        elevation={0}
        sx={{
          overflow: "hidden",
          border: "1px solid rgba(36,74,112,0.08)",
          borderRadius: "18px",
          backgroundColor: "var(--color-cream)",
          boxShadow: "0 14px 32px rgba(18,47,77,0.065)",
          transition: "box-shadow 220ms ease, border-color 220ms ease",

          "&:hover": {
            borderColor: "rgba(36,74,112,0.13)",
            boxShadow: "0 18px 38px rgba(18,47,77,0.09)",
          },
        }}
      >
        <Box
          sx={{
            px: tableHeaderPx,
            py: 1.25,
            borderBottom: "1px solid rgba(36,74,112,0.07)",
          }}
        >
          <Typography
            sx={{
              color: "var(--color-navy-deep)",
              fontSize: "16px",
              fontWeight: 800,
            }}
          >
            {tableTitle}
          </Typography>

          <Typography
            sx={{
              mt: tableSubtitleSize === "10px" ? 0.3 : 0.25,
              color: "var(--color-muted)",
              fontSize: tableSubtitleSize,
            }}
          >
            {tableDescription}
          </Typography>
        </Box>

        <Box sx={tableBodySx}>
          {customTableContent || <Table {...tableProps} />}

          {paginationPlacement === "inline" && pagination && (
            <PaginationControls
              pagination={pagination}
              page={page}
              onPageChange={onPageChange}
              limit={limit}
              onLimitChange={onLimitChange}
              label={paginationLabel}
            />
          )}
        </Box>

        {paginationPlacement === "footer" && pagination && (
          <Box
            sx={{
              px: { xs: 1.5, md: 2.5 },
              py: 1.5,
              borderTop: "1px solid rgba(36,74,112,0.07)",
            }}
          >
            <PaginationControls
              pagination={pagination}
              page={page}
              onPageChange={onPageChange}
              limit={limit}
              onLimitChange={onLimitChange}
              label={paginationLabel}
            />
          </Box>
        )}
      </Paper>

      {dialogs}
    </Box>
  </Container>
);

export default EntityListPage;
