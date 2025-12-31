import { createGlobalStyle } from "styled-components"

const GlobalStyle = createGlobalStyle`
  html, * {
		box-sizing: border-box;
	}

  html {
    overflow: hidden;
    width: 100%;
    height: 100%;
  }

	body {
    margin: 0;
    padding: 0;
    overflow: hidden;
    width: 100%;
    height: 100%;
    font-family: sans-serif;
  }

  #__next {
    overflow: hidden;
    width: 100%;
    height: 100%;
  }

`

export default GlobalStyle
