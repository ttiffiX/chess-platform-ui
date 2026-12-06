# chess-platform-ui

Web interface of an online chess platform.

## Authentication
- Google sign-in
- Session refreshed automatically before it expires

## Home & Matchmaking
- Choose a time control: Unlimited, Bullet, Blitz, Rapid, Classical
- Find or cancel a search for an opponent
- Shortcut back to a game in progress

## Game Room
- Interactive board showing only legal moves
- Piece picker for promotion
- Clocks for both sides
- Player cards with captured pieces and material advantage
- Offer / accept / decline a draw, and resign
- Move history with review of earlier positions
- Automatic reconnection when the connection drops

## Game History
- Paginated list of finished games
- Win / loss / draw and opponent for each game
- Button to open the analysis

## Game Analysis
- Review a finished game with clocks and player cards as during play
- Try a different move from any position to create variations
- Move tree with nested variations
- First / previous / next / last navigation

## General
- Toast notifications for errors and events
- Responsive layout for desktop and mobile

## Tech Stack
React · TypeScript · Vite · Tailwind CSS · STOMP/SockJS · Axios