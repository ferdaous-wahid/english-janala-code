const createElement = (arr) => {
  const htmlElements = arr.map((el) => `<span class="btn">${el}</span>`);
  console.log(htmlElements.json(" "));
};
const synonyms = ["Hello", "Hi", "kdk"];
createElement(synonyms);
