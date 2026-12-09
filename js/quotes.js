// Curated quotes. Categories mirror the word banks; fall back to all quotes.
// Text uses straight punctuation so it can be typed on a standard keyboard.

export const QUOTES = [
  // General
  { category: "general", author: "Lao Tzu", text: "The journey of a thousand miles begins with a single step." },
  { category: "general", author: "Nelson Mandela", text: "It always seems impossible until it is done." },
  { category: "general", author: "Steve Jobs", text: "The only way to do great work is to love what you do." },
  { category: "general", author: "Isaac Newton", text: "What we know is a drop, what we do not know is an ocean." },
  { category: "general", author: "Steve Jobs", text: "Stay hungry, stay foolish." },

  // Computer science
  { category: "cs", author: "Edsger W. Dijkstra", text: "The question of whether a computer can think is no more interesting than the question of whether a submarine can swim." },
  { category: "cs", author: "Edsger W. Dijkstra", text: "Simplicity is prerequisite for reliability." },
  { category: "cs", author: "Donald Knuth", text: "Premature optimization is the root of all evil." },
  { category: "cs", author: "Linus Torvalds", text: "Talk is cheap. Show me the code." },
  { category: "cs", author: "Harold Abelson", text: "Programs must be written for people to read, and only incidentally for machines to execute." },

  // Medicine
  { category: "medicine", author: "William Osler", text: "The good physician treats the disease; the great physician treats the patient who has the disease." },
  { category: "medicine", author: "Hippocrates", text: "Wherever the art of medicine is loved, there is also a love of humanity." },
  { category: "medicine", author: "Hippocrates", text: "First, do no harm." },
  { category: "medicine", author: "William Osler", text: "Medicine is a science of uncertainty and an art of probability." },

  // Physics
  { category: "physics", author: "Albert Einstein", text: "The important thing is not to stop questioning." },
  { category: "physics", author: "Richard Feynman", text: "What I cannot create, I do not understand." },
  { category: "physics", author: "Albert Einstein", text: "Nothing happens until something moves." },
  { category: "physics", author: "Neil deGrasse Tyson", text: "The universe is under no obligation to make sense to you." },
  { category: "physics", author: "Albert Einstein", text: "If you cannot explain it simply, you do not understand it well enough." },

  // Astronomy
  { category: "astronomy", author: "Carl Sagan", text: "The cosmos is within us. We are made of star-stuff." },
  { category: "astronomy", author: "Carl Sagan", text: "Somewhere, something incredible is waiting to be known." },
  { category: "astronomy", author: "Carl Sagan", text: "We are a way for the cosmos to know itself." },
  { category: "astronomy", author: "Konstantin Tsiolkovsky", text: "The Earth is the cradle of humanity, but mankind cannot stay in the cradle forever." },

  // Biology
  { category: "biology", author: "Theodosius Dobzhansky", text: "Nothing in biology makes sense except in the light of evolution." },
  { category: "biology", author: "Charles Darwin", text: "The love for all living creatures is the most noble attribute of man." },
  { category: "biology", author: "Henry David Thoreau", text: "Nature will bear the closest inspection." },

  // Chemistry
  { category: "chemistry", author: "Antoine Lavoisier", text: "Nothing is lost, nothing is created, everything is transformed." },
  { category: "chemistry", author: "Richard Feynman", text: "Everything is made of atoms." },
  { category: "chemistry", author: "Carl Jung", text: "The meeting of two personalities is like the contact of two chemical substances: if there is any reaction, both are transformed." },

  // Mathematics
  { category: "math", author: "Albert Einstein", text: "Pure mathematics is, in its way, the poetry of logical ideas." },
  { category: "math", author: "Carl Friedrich Gauss", text: "Mathematics is the queen of the sciences." },
  { category: "math", author: "Galileo Galilei", text: "The book of nature is written in the language of mathematics." },
  { category: "math", author: "Leopold Kronecker", text: "God made the integers; all else is the work of man." },
];

export function quotesFor(category) {
  const matches = QUOTES.filter((q) => q.category === category);
  return matches.length ? matches : QUOTES;
}

export function pickQuote(category, avoidText) {
  const source = quotesFor(category);
  const substantial = source.filter((q) => q.text.split(/\s+/).length >= 7);
  const pool = substantial.length ? substantial : source;
  const choices = pool.filter((q) => q.text !== avoidText);
  const finalPool = choices.length ? choices : pool;
  return finalPool[Math.floor(Math.random() * finalPool.length)];
}
