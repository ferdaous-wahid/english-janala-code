// State Management
let currentWords = [];
let savedWords = JSON.parse(localStorage.getItem("savedWords")) || [];
let currentLessonId = null;

// Utility: Create HTML elements from array
const createElements = (arr) => {
  if (!arr || arr.length === 0) return "<span>No details available</span>";
  const htmlElements = arr.map((el) => `<span class="badge badge-outline mr-1">${el}</span>`);
  return htmlElements.join(" ");
};

// Utility: Manage Loading Spinner
const manageSpinner = (status) => {
  if (status == true) {
    document.getElementById("spinner").classList.remove("hidden");
    document.getElementById("word-container").classList.add("hidden");
  } else {
    document.getElementById("word-container").classList.remove("hidden");
    document.getElementById("spinner").classList.add("hidden");
  }
};

// --- Lesson Navigation ---

// Load Lessons
const loadLesson = () => {
  fetch("https://openapi.programming-hero.com/api/levels/all")
    .then((res) => res.json())
    .then((json) => displayLesson(json.data))
    .catch((err) => console.error("Failed to load lessons:", err));
};

// Display Lessons
const displayLesson = (lessons) => {
  const levelContainer = document.getElementById("level-container");
  levelContainer.innerHTML = "";

  // Add "All Words" Button
  const allWordsBtnDiv = document.createElement("div");
  allWordsBtnDiv.innerHTML = `
      <button id="lesson-btn-all" class="btn btn-primary btn-outline lesson-btn">
        <i class="fa-solid fa-list"></i> All Words
      </button>
    `;
  levelContainer.appendChild(allWordsBtnDiv);
  document.getElementById("lesson-btn-all").addEventListener("click", () => loadAllWords());

  for (let lesson of lessons) {
    const btnDiv = document.createElement("div");
    btnDiv.innerHTML = `
      <button id="lesson-btn-${lesson.level_no}" class="btn btn-primary btn-outline lesson-btn">
        <i class="fa-solid fa-book-open"></i> Lesson - ${lesson.level_no}
      </button>
    `;
    levelContainer.appendChild(btnDiv);
    document.getElementById(`lesson-btn-${lesson.level_no}`).addEventListener("click", () => loadLevelWord(lesson.level_no));
  }
};

// Manage Active State for Buttons
const setActiveButton = (id) => {
  const lessonButtons = document.querySelectorAll(".lesson-btn");
  lessonButtons.forEach((btn) => btn.classList.remove("active"));

  if (id === "all") {
    const clickBtn = document.getElementById("lesson-btn-all");
    if (clickBtn) clickBtn.classList.add("active");
  } else if (id) {
    const clickBtn = document.getElementById(`lesson-btn-${id}`);
    if (clickBtn) clickBtn.classList.add("active");
  }
};

// --- Word Display & Logic ---

// Load Words for a specific Level
const loadLevelWord = (id) => {
  currentLessonId = id;
  manageSpinner(true);
  const url = `https://openapi.programming-hero.com/api/level/${id}`;
  fetch(url)
    .then((res) => res.json())
    .then((data) => {
      setActiveButton(id);
      currentWords = data.data; // Store state
      dispayLevelWord(currentWords);
    })
    .catch((err) => {
      console.error("Failed to load words", err);
      manageSpinner(false);
    });
};

// Load All Words
const loadAllWords = () => {
  currentLessonId = "all";
  manageSpinner(true);
  const url = `https://openapi.programming-hero.com/api/words/all`;
  fetch(url)
    .then((res) => res.json())
    .then((data) => {
      setActiveButton("all");
      currentWords = data.data; // Store state
      dispayLevelWord(currentWords);
    })
    .catch((err) => {
      console.error("Failed to load all words", err);
      manageSpinner(false);
    });
};

// Display Words (Reusable for Load & Search)
const dispayLevelWord = (words) => {
  const wordContainer = document.getElementById("word-container");
  wordContainer.innerHTML = "";

  if (!words || words.length === 0) {
    wordContainer.innerHTML = `
    <div class="text-center col-span-full py-10 space-y-6 font-bangla">
        <div class="text-6xl text-gray-300"><i class="fa-regular fa-folder-open"></i></div>
        <p class="text-xl font-medium text-gray-500">
        No words found for this lesson or search query.
        </p>
         <h2 class="font-bold text-2xl text-gray-400">
        Try another Lesson or Search term
        </h2>
      </div>
    `;
    manageSpinner(false);
    return;
  }

  words.forEach((word) => {
    const isSaved = savedWords.some((w) => w.word === word.word); // Check if saved
    const card = document.createElement("div");
    card.className = "card bg-base-100 shadow-xl hover:shadow-2xl transition-all duration-300 border border-gray-100";

    // Construct inner HTML without inline handlers
    card.innerHTML = `
    <div class="card-body items-center text-center">
        <h2 class="card-title text-3xl mb-2 text-primary font-bold">${word.word ? word.word : "N/A"}</h2>
        <p class="text-gray-500 text-sm uppercase tracking-wide">Meaning / Pronunciation</p>
        <div class="text-xl font-medium font-bangla mt-1">${word.meaning ? word.meaning : "N/A"} / ${word.pronunciation ? word.pronunciation : "N/A"}</div>
        
        <div class="card-actions justify-center mt-6 gap-4 w-full">
          <button class="btn btn-sm btn-circle btn-outline btn-info tooltip btn-details" data-tip="Details">
            <i class="fa-solid fa-circle-info text-lg"></i>
          </button>
           <button class="btn btn-sm btn-circle btn-outline btn-success tooltip btn-pronounce" data-tip="Pronounce">
            <i class="fa-solid fa-volume-high text-lg"></i>
          </button>
           <button class="btn btn-sm btn-circle btn-outline ${isSaved ? "btn-error" : "btn-secondary"} tooltip btn-save" data-tip="${isSaved ? "Unsave" : "Save"}">
            <i class="${isSaved ? "fa-solid" : "fa-regular"} fa-heart text-lg"></i>
          </button>
        </div>
      </div>
    `;

    // Attach Event Listeners
    const detailsBtn = card.querySelector(".btn-details");
    detailsBtn.onclick = () => loadWordDetail(word._id);

    const pronounceBtn = card.querySelector(".btn-pronounce");
    pronounceBtn.onclick = () => pronounceWord(word.word);

    const saveBtn = card.querySelector(".btn-save");
    saveBtn.onclick = () => saveWord(word, saveBtn);

    wordContainer.append(card);
  });
  manageSpinner(false);
};

// --- Search Functionality ---

const handleSearch = (query) => {
  setActiveButton(null); // Reset active button as requested
  const lowerQuery = query.toLowerCase();
  const filteredWords = currentWords.filter(
    (word) =>
      (word.word && word.word.toLowerCase().includes(lowerQuery)) || (word.meaning && word.meaning.toLowerCase().includes(lowerQuery))
  );
  dispayLevelWord(filteredWords);
};

// --- Vocabulary Details (Modal) ---

const loadWordDetail = async (id) => {
  const url = `https://openapi.programming-hero.com/api/word/${id}`;
  try {
    const res = await fetch(url);
    const details = await res.json();
    displayWordDetails(details.data);
  } catch (error) {
    console.error("Error fetching details:", error);
  }
};

const displayWordDetails = (word) => {
  const detailsBox = document.getElementById("details-container");

  // Clear previous content to avoid appending
  detailsBox.innerHTML = "";

  // Create elements safely or use innerHTML with caution (API response assumed safeish, but better to be careful)
  // For simplicity and matching previous style, using template literals but logic is now in a function driven by data

  detailsBox.innerHTML = `
    <div class="text-center mb-6">
        <h2 class="text-4xl font-bold text-primary mb-2">${word.word}</h2>
        <div class="flex justify-center items-center gap-2 text-gray-600">
             <span><i class="fa-solid fa-language"></i> ${word.pronunciation}</span>
             <button id="modal-pronounce-btn" class="btn btn-xs btn-circle btn-ghost"><i class="fa-solid fa-volume-high"></i></button>
        </div>
    </div>
    
    <div class="grid gap-4 text-left">
        <div class="p-4 bg-base-200 rounded-lg">
             <h3 class="font-bold text-sm text-gray-500 uppercase mb-1">Meaning</h3>
             <p class="text-xl font-bangla">${word.meaning}</p>
        </div>
        
         <div class="p-4 bg-base-200 rounded-lg">
             <h3 class="font-bold text-sm text-gray-500 uppercase mb-1">Example Sentence</h3>
             <p class="italic text-lg">"${word.sentence || "No sentence available"}"</p>
        </div>

        <div class="p-4 bg-base-200 rounded-lg">
             <h3 class="font-bold text-sm text-gray-500 uppercase mb-1">Synonyms</h3>
             <div class="flex flex-wrap gap-2 mt-2">
                ${createElements(word.synonyms)}
             </div>
        </div>
    </div>
  `;

  document.getElementById("modal-pronounce-btn").onclick = () => pronounceWord(word.word);
  document.getElementById("word_modal").showModal();
};

// --- Pronunciation (TTS) ---

const pronounceWord = (word) => {
  const utterance = new SpeechSynthesisUtterance(word);
  utterance.lang = "en-EN"; // English
  window.speechSynthesis.speak(utterance);
};

// --- Save Word Feature ---

const saveWord = (wordObjFull, btnElement) => {
  // Destructure needed props or use full object. 
  // API returns full object, let's use what we need.
  const { word, meaning, pronunciation, _id } = wordObjFull;

  const wordObj = { word, meaning, pronunciation, _id };
  const existingIndex = savedWords.findIndex((w) => w.word === word);

  if (existingIndex > -1) {
    // Remove if already saved
    savedWords.splice(existingIndex, 1);
  } else {
    // Add if not saved
    savedWords.push(wordObj);
  }

  localStorage.setItem("savedWords", JSON.stringify(savedWords));

  // Update UI immediately for the clicked button
  const isSaved = savedWords.some((w) => w.word === word);
  if (btnElement) {
    // Toggle classes and icon
    if (isSaved) {
      btnElement.classList.remove('btn-secondary');
      btnElement.classList.add('btn-error');
      btnElement.setAttribute('data-tip', 'Unsave');
      btnElement.innerHTML = '<i class="fa-solid fa-heart text-lg"></i>';
    } else {
      btnElement.classList.remove('btn-error');
      btnElement.classList.add('btn-secondary');
      btnElement.setAttribute('data-tip', 'Save');
      btnElement.innerHTML = '<i class="fa-regular fa-heart text-lg"></i>';
    }
  }

  // If in "Saved Words" view, re-render
  if (document.getElementById("word-container").getAttribute("data-view") === "saved") {
    displaySavedWords();
  }
};

const displaySavedWords = () => {
  setActiveButton(null);
  const wordContainer = document.getElementById("word-container");
  wordContainer.setAttribute("data-view", "saved");
  document.getElementById("search-input").value = ""; // Clear search

  // Using displayLevelWord but with savedWords data
  dispayLevelWord(savedWords);
};

// --- Initialization ---

// Show default message on load
document.getElementById("word-container").innerHTML = `
    <div class="col-span-full text-center py-20">
        <h2 class="text-3xl font-bold text-gray-400">Please Select a Lesson to Start</h2>
        <p class="text-gray-500 mt-2">Choose a lesson from the list above to view vocabulary.</p>
    </div>
`;

loadLesson();
