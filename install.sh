#!/usr/bin/env bash
#
# LWJF Installer
#
# Installs LWJF to ~/.lwjf and adds to PATH
#
# Usage:
#   ./install.sh              # Install from current directory
#   curl ... | bash           # Install from GitHub (future)
#
# Options:
#   --prefix DIR    Install to DIR instead of ~/.lwjf
#   --no-path       Don't modify shell config

set -euo pipefail

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
BLUE='\033[0;34m'
BOLD='\033[1m'
NC='\033[0m'

# Configuration
PREFIX="${HOME}/.lwjf"
MODIFY_PATH=1
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# Parse arguments
while [[ $# -gt 0 ]]; do
  case "$1" in
    --prefix)
      PREFIX="$2"
      shift 2
      ;;
    --no-path)
      MODIFY_PATH=0
      shift
      ;;
    *)
      echo "Unknown option: $1" >&2
      exit 1
      ;;
  esac
done

echo -e "${BOLD}Installing LWJF${NC}"
echo ""

# Check dependencies
echo -e "${BLUE}Checking dependencies...${NC}"

missing=()
command -v jq &>/dev/null || missing+=("jq")
command -v oxlint &>/dev/null || missing+=("oxlint")

if [[ ${#missing[@]} -gt 0 ]]; then
  echo -e "${RED}Missing dependencies: ${missing[*]}${NC}"
  echo ""
  echo "Install with:"
  for dep in "${missing[@]}"; do
    case "$dep" in
      jq) echo "  sudo apt install jq  # or brew install jq" ;;
      oxlint) echo "  npm install -g oxlint" ;;
    esac
  done
  echo ""
  echo "Then re-run this installer."
  exit 1
fi

echo -e "  ${GREEN}✓${NC} jq"
echo -e "  ${GREEN}✓${NC} oxlint"

# Check for pi (optional)
if command -v pi &>/dev/null; then
  echo -e "  ${GREEN}✓${NC} pi"
else
  echo -e "  ${BLUE}→${NC} pi not found (needed for Judge agent)"
fi

echo ""

# Install to prefix
if [[ "$SCRIPT_DIR" != "$PREFIX" ]]; then
  echo -e "${BLUE}Installing to $PREFIX...${NC}"
  
  # Create directory
  mkdir -p "$PREFIX"
  
  # Copy files
  cp -r "$SCRIPT_DIR"/{bin,detectors,rules,prompts,templates,docs,examples,schema,README.md} "$PREFIX/"
  
  echo -e "  ${GREEN}✓${NC} Copied files"
else
  echo -e "${BLUE}Already at $PREFIX${NC}"
fi

# Make scripts executable
chmod +x "$PREFIX/bin/"*
echo -e "  ${GREEN}✓${NC} Made scripts executable"

# Add to PATH
if [[ $MODIFY_PATH -eq 1 ]]; then
  SHELL_CONFIG=""
  PATH_LINE="export PATH=\"$PREFIX/bin:\$PATH\""
  
  # Detect shell config file
  if [[ -n "${ZSH_VERSION:-}" ]] || [[ "$SHELL" == *"zsh"* ]]; then
    SHELL_CONFIG="$HOME/.zshrc"
  elif [[ -n "${BASH_VERSION:-}" ]] || [[ "$SHELL" == *"bash"* ]]; then
    if [[ -f "$HOME/.bashrc" ]]; then
      SHELL_CONFIG="$HOME/.bashrc"
    elif [[ -f "$HOME/.bash_profile" ]]; then
      SHELL_CONFIG="$HOME/.bash_profile"
    fi
  fi
  
  if [[ -n "$SHELL_CONFIG" ]]; then
    if ! grep -q "lwjf" "$SHELL_CONFIG" 2>/dev/null; then
      echo "" >> "$SHELL_CONFIG"
      echo "# LWJF" >> "$SHELL_CONFIG"
      echo "$PATH_LINE" >> "$SHELL_CONFIG"
      echo -e "  ${GREEN}✓${NC} Added to PATH in $SHELL_CONFIG"
    else
      echo -e "  ${BLUE}→${NC} PATH already configured in $SHELL_CONFIG"
    fi
  else
    echo -e "  ${BLUE}→${NC} Could not detect shell config file"
    echo "     Add manually: $PATH_LINE"
  fi
fi

echo ""
echo -e "${GREEN}${BOLD}Installation complete!${NC}"
echo ""
echo "To start using LWJF:"
echo ""
echo "  1. Restart your shell or run:"
echo "     source ${SHELL_CONFIG:-~/.bashrc}"
echo ""
echo "  2. Initialize in a project:"
echo "     cd your-project"
echo "     lwjf init"
echo ""
echo "  3. Run lint to see warnings:"
echo "     oxlint -c .oxlintrc.json src/"
echo ""
echo "Documentation: $PREFIX/README.md"
