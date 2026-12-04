/** @jest-environment jsdom */
const React = require("react");
const ReactDOM = require("react-dom");
const { act } = require("react-dom/test-utils");
const { Stream } = require("../src");

describe("poster updates", () => {
  let root, api, writes;
  const render = (src, poster) =>
    act(() => {
      ReactDOM.render(React.createElement(Stream, { src, poster }), root);
    });

  beforeEach(() => {
    root = document.createElement("div");
    writes = [];
    window.Stream = jest.fn((iframe) => {
      let poster = new URL(iframe.src).searchParams.get("poster") || "";
      api = {
        get poster() {
          return poster;
        },
        set poster(value) {
          writes.push(value);
          poster = value;
        },
        addEventListener() {},
        removeEventListener() {},
      };
      return api;
    });
  });

  afterEach(() => {
    act(() => {
      ReactDOM.unmountComponentAtNode(root);
    });
    delete window.Stream;
  });

  it("updates the poster with the picked video without replacing the iframe", () => {
    render("first", "first.jpg");
    const iframe = root.querySelector("iframe");
    const url = iframe.src;
    render("second", "second.jpg");
    expect(api.src).toBe("second");
    expect(api.poster).toBe("second.jpg");
    render("second", undefined);
    expect(api.poster).toBe("");
    expect(root.querySelector("iframe")).toBe(iframe);
    expect(iframe.src).toBe(url);
    expect(window.Stream).toHaveBeenCalledTimes(1);
  });

  it("leaves an embed poster alone until overridden and restores it on omission", () => {
    const url = "https://iframe.cloudflarestream.com/first?poster=embed.jpg";
    render(url, undefined);
    expect(writes).toEqual([]);
    render(url, "override.jpg");
    render(url, "");
    render(url, undefined);
    expect(writes).toEqual(["override.jpg", "", "embed.jpg"]);
  });
});
