#!/bin/bash
# Get Trirong Light and Anuphan (SIL Open Font License) for rendering here and for the fonts.zip you hand over with the deck.
cd "$(dirname "$0")" || exit 1; mkdir -p f && (cd f && npm i --silent --prefix . @expo-google-fonts/trirong @expo-google-fonts/anuphan) || exit 1
rm -rf fz; mkdir -p fz ~/.fonts/story_deck; for n in Trirong_300Light Trirong_400Regular Anuphan_400Regular Anuphan_700Bold; do cp "$(find f/node_modules -name "$n.ttf" | head -1)" fz/ || exit 1; done
for n in trirong anuphan; do cp f/node_modules/@expo-google-fonts/$n/LICENSE_FONT fz/${n}_LICENSE.txt; done; cp fz/*.ttf ~/.fonts/story_deck/; fc-cache -f; (cd fz && zip -q ../fonts.zip *); ls fz
