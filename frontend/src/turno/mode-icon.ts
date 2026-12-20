import { Component, input } from '@angular/core';

// Small, grid-aligned illustrations shared by the entrance and the lobby.
@Component({
  selector: 'mode-icon',
  styles: [':host,svg { display:block; width:100%; height:100% }'],
  template: `
    <svg viewBox="0 0 36 36" aria-hidden="true" fill="#263536" shape-rendering="crispEdges">
      <path d="M5 31h26v2H5z" fill="#cf9d5a" opacity=".48" />
      @switch (mode()) {
        @case ('survival') {
          <path d="M2 12h32v6h-3v10h-3v3H8v-3H5V18H2zM5 8h26v4H5zM13 5h10v3H13z" />
          <path d="M7 14h22v12h-3v3H10v-3H7z" fill="#dd4938" />
          <path d="M7 14h22v4H7zM10 19h3v7h-3zM7 10h22v2H7z" fill="#ffb356" />
          <path d="M8 3h2v4H8zM26 2h2v4h-2z" fill="#347d7c" />
          <path d="M23 18h4v8h-4z" fill="#a33725" />
        }
        @case ('birthday') {
          <path d="M4 13h28v15h2v3H2v-3h2zM16 7h4v6h-4z" />
          <path d="M6 17h24v11H6z" fill="#ac5437" />
          <path d="M6 22h24v3H6zM6 15h24v4h-3v2h-4v-3h-5v2h-4v-2h-4v2H6z" fill="#fff6d8" />
          <path d="M7 12h6v4H7zM23 12h6v4h-6zM16 3h4v4h-4zM18 1h2v3h-2z" fill="#ed5047" />
          <path d="M8 10h3v2H8zM25 10h3v2h-3z" fill="#428f59" />
        }
        @case ('manager') {
          <path d="M4 8h12V6h6V4h6V2h3v26h-4v-2h-5v-2h-6v-2h-3l3 9H8l-3-10H2V10h2z" />
          <path d="M5 11h10v8H5zM10 22l2 7h-2l-2-7z" fill="#437d89" />
          <path d="M17 10h4V8h5v14h-5v-2h-4z" fill="#f06339" />
          <path d="M17 10h4V8h5v4h-5v2h-4z" fill="#ffbd64" />
          <path d="M28 5h1v19h-1zM6 12h7v2H6z" fill="#fff0cf" />
          <path d="M33 10h2v10h-2z" />
        }
        @case ('chain') {
          <path d="M1 7h11v10H9v2h5v11H1V19h3v-2H1zM24 7h11v10h-3v2h3v11H22V19h5v-2h-3z" />
          <path d="M3 9h7v6H3zM26 9h7v6h-7z" fill="#f7ad70" />
          <path d="M3 21h9v7H3zM3 7h8v4H3z" fill="#35aa9d" />
          <path d="M24 21h9v7h-9zM25 7h8v4h-8z" fill="#e75535" />
          <path d="M7 12h2v2H7zM27 12h2v2h-2zM16 5h4v3h3v5h-3v3h-4v-3h-3V8h3z" />
          <path d="M16 8h4v5h-4zM14 23h8v3h-8z" fill="#f7b629" />
        }
        @case ('tips') {
          <path d="M10 4h16v3h4v4h3v14h-3v4h-4v3H10v-3H6v-4H3V11h3V7h4z" />
          <path d="M11 6h14v3h3v3h3v11h-3v4h-4v3H12v-3H8v-4H5V12h3V9h3z" fill="#e48b21" />
          <path d="M11 7h13v3h3v4h2v7h-2v4h-4v2H12v-2H9v-4H7v-8h2v-3h2z" fill="#ffcb42" />
          <path
            d="M16 10h7v3h-6v2h5v2h-6v2h5v2h-4v1h6v3h-7v-2h-2v-2h-2v-2h2v-2h-2v-2h2v-3h2z"
            fill="#ae5f18"
          />
          <path d="M5 2h2v3h3v2H7v3H5V7H2V5h3z" fill="#fffcdd" />
        }
        @default {
          <path d="M10 7h2V5h3V3h7v2h3v2h5v3h3v10h-3v2h-3v9H9v-9H6v-2H3V10h3V7z" />
          <path d="M7 10h6V8h3V6h5v2h2v3h3V9h3v3h2v6h-3v2h-3v9H11v-9H8v-2H6v-6h1z" fill="#fffdf3" />
          <path d="M11 23h14v3H11zM21 17h2v6h-2zM14 18h2v5h-2z" fill="#68b8ac" />
          <path d="M11 26h14v3H11z" fill="#e25c38" />
        }
      }
    </svg>
  `,
})
export class ModeIcon {
  mode = input('');
}
