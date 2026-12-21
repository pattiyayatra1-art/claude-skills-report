#!/usr/bin/env bash
# Make PDFs of TH Sarabun New documents render correctly on Linux (cloud sessions):
# installs Laksaman (TLWG's metric-compatible TH Sarabun clone, GPL) and maps the name to it.
set -e
if ! fc-list | grep -qi laksaman; then
  (apt-get install -y fonts-tlwg-laksaman || (apt-get update && apt-get install -y fonts-tlwg-laksaman)) >/dev/null
fi
mkdir -p ~/.config/fontconfig
cat > ~/.config/fontconfig/fonts.conf <<'XML'
<?xml version="1.0"?><!DOCTYPE fontconfig SYSTEM "fonts.dtd">
<fontconfig><alias binding="same"><family>TH Sarabun New</family><prefer><family>Laksaman</family></prefer></alias></fontconfig>
XML
fc-cache -f >/dev/null
fc-match "TH Sarabun New"
