(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.TopicKnowledge = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  /**
   * Curated multi-domain topic knowledge packs for offline / zero-API-key topic quiz generation.
   * Each topic pack includes keywords and high-quality MCQs across difficulty levels.
   */

  const TOPIC_PACKS = [
    {
      id: 'photosynthesis-biology',
      title: 'Photosynthesis & Cellular Biology',
      keywords: ['photosynthesis', 'chlorophyll', 'chloroplast', 'plant', 'biology', 'cell', 'mitochondria', 'atp', 'calvin'],
      questions: [
        {
          question: 'Which organelle is the primary site of photosynthesis in plant cells?',
          options: ['Chloroplast', 'Mitochondrion', 'Golgi apparatus', 'Endoplasmic reticulum'],
          correctIndex: 0,
          explanation: 'Chloroplasts contain chlorophyll and thylakoid membranes where light-dependent and Calvin cycle reactions take place.',
          difficulty: 'easy',
        },
        {
          question: 'Which pigment absorbs light energy most efficiently in the red and blue wavelengths during photosynthesis?',
          options: ['Chlorophyll a', 'Hemoglobin', 'Melanin', 'Keratin'],
          correctIndex: 0,
          explanation: 'Chlorophyll a is the primary photosynthetic pigment that absorbs blue-violet and red light while reflecting green light.',
          difficulty: 'easy',
        },
        {
          question: 'What are the two main outputs of the light-dependent reactions used to power the Calvin cycle?',
          options: ['ATP and NADPH', 'Glucose and oxygen', 'Pyruvate and NADH', 'Carbon dioxide and water'],
          correctIndex: 0,
          explanation: 'Light-dependent reactions capture solar energy to produce ATP and NADPH, which drive carbon fixation in the Calvin cycle.',
          difficulty: 'medium',
        },
        {
          question: 'Where inside the chloroplast does the Calvin cycle (light-independent reactions) occur?',
          options: ['Stroma', 'Thylakoid lumen', 'Outer membrane', 'Cristae'],
          correctIndex: 0,
          explanation: 'The Calvin cycle takes place in the stroma, the fluid-filled space surrounding the thylakoid membranes.',
          difficulty: 'medium',
        },
        {
          question: 'Which enzyme catalyzes the fixation of atmospheric CO2 onto RuBP in the first step of the Calvin cycle?',
          options: ['RuBisCO', 'ATP synthase', 'DNA polymerase', 'Amylase'],
          correctIndex: 0,
          explanation: 'RuBisCO (ribulose-1,5-bisphosphate carboxylase-oxygenase) catalyzes carbon fixation in the Calvin cycle.',
          difficulty: 'hard',
        },
        {
          question: 'What gas is released as a byproduct when water molecules are split during the light-dependent reactions?',
          options: ['Oxygen (O2)', 'Nitrogen (N2)', 'Methane (CH4)', 'Carbon monoxide (CO)'],
          correctIndex: 0,
          explanation: 'Photolysis splits H2O molecules to replenish electrons in Photosystem II, releasing O2 gas as a byproduct.',
          difficulty: 'easy',
        },
        {
          question: 'Which microscopic leaf structures regulate gas exchange (CO2 intake and O2 release) in plants?',
          options: ['Stomata', 'Xylem vessels', 'Root hairs', 'Plasmodesmata'],
          correctIndex: 0,
          explanation: 'Stomata are pores flanked by guard cells that open and close to balance CO2 uptake with water loss.',
          difficulty: 'medium',
        },
      ],
    },
    {
      id: 'machine-learning-ai',
      title: 'Machine Learning & Artificial Intelligence',
      keywords: ['machine learning', 'artificial intelligence', 'ai', 'neural', 'deep learning', 'ml', 'supervised', 'regression', 'classification', 'transformer', 'llm'],
      questions: [
        {
          question: 'Which type of machine learning trains a model using labeled input-output pairs?',
          options: ['Supervised learning', 'Unsupervised learning', 'Reinforcement learning', 'Dimensionality reduction'],
          correctIndex: 0,
          explanation: 'Supervised learning uses labeled datasets (inputs paired with known target outputs) to learn predictive mappings.',
          difficulty: 'easy',
        },
        {
          question: 'What phenomenon occurs when a model memorizes noise in the training set and performs poorly on unseen test data?',
          options: ['Overfitting', 'Underfitting', 'Gradient clipping', 'Batch normalization'],
          correctIndex: 0,
          explanation: 'Overfitting happens when a model captures training-set noise and specific patterns that fail to generalize to new data.',
          difficulty: 'easy',
        },
        {
          question: 'Which optimization algorithm iteratively updates model parameters in the opposite direction of the loss gradient?',
          options: ['Gradient descent', 'K-means clustering', 'Principal component analysis', 'Decision tree pruning'],
          correctIndex: 0,
          explanation: 'Gradient descent minimizes a loss function by taking steps proportional to the negative gradient of the loss.',
          difficulty: 'medium',
        },
        {
          question: 'In classification evaluation, what does Precision measure?',
          options: [
            'The proportion of predicted positives that are truly positive',
            'The proportion of actual positives correctly identified',
            'The overall percentage of correct predictions across all classes',
            'The area under the learning rate curve',
          ],
          correctIndex: 0,
          explanation: 'Precision = TP / (TP + FP), measuring how reliable positive predictions are; Recall measures TP / (TP + FN).',
          difficulty: 'medium',
        },
        {
          question: 'What key mechanism allows Transformer architectures to weigh relationships between all tokens in a sequence simultaneously?',
          options: ['Self-attention', 'Max pooling', 'Recurrent hidden state', 'K-nearest neighbors'],
          correctIndex: 0,
          explanation: 'Self-attention computes pairwise relevance scores across tokens in parallel, enabling long-range context modeling.',
          difficulty: 'medium',
        },
        {
          question: 'Which technique penalizes large model weights (L2 norm) to reduce overfitting?',
          options: ['Ridge regularization', 'Data leakage', 'Label smoothing', 'Bootstrapping'],
          correctIndex: 0,
          explanation: 'L2 (Ridge) regularization adds the squared magnitude of weights to the loss function to discourage overly complex models.',
          difficulty: 'hard',
        },
        {
          question: 'Why is a separate validation dataset used during model development?',
          options: [
            'To tune hyperparameters without leaking test-set information',
            'To permanently increase the size of the training set',
            'To bypass the need for an activation function',
            'To encrypt model weights before deployment',
          ],
          correctIndex: 0,
          explanation: 'A validation set evaluates design and hyperparameter choices while keeping the final test set unbiased.',
          difficulty: 'easy',
        },
      ],
    },
    {
      id: 'data-structures-algorithms',
      title: 'Data Structures & Algorithms',
      keywords: ['algorithm', 'data structure', 'array', 'linked list', 'tree', 'graph', 'hash', 'sorting', 'stack', 'queue', 'big o', 'complexity', 'dsa'],
      questions: [
        {
          question: 'What is the average-case time complexity of looking up a value by key in a hash table?',
          options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
          correctIndex: 0,
          explanation: 'With a well-distributed hash function and controlled load factor, hash table lookups run in O(1) expected time.',
          difficulty: 'easy',
        },
        {
          question: 'Which data structure follows the Last-In, First-Out (LIFO) principle?',
          options: ['Stack', 'Queue', 'Min-heap', 'Adjacency matrix'],
          correctIndex: 0,
          explanation: 'A stack pushes and pops elements from the same end (top), enforcing Last-In, First-Out ordering.',
          difficulty: 'easy',
        },
        {
          question: 'Which graph traversal algorithm guarantees finding the shortest path in an unweighted graph?',
          options: ['Breadth-First Search (BFS)', 'Depth-First Search (DFS)', 'Topological Sort', 'Prim’s Algorithm'],
          correctIndex: 0,
          explanation: 'BFS explores vertices level by level in order of edge distance from the source, finding the minimum-edge path first.',
          difficulty: 'medium',
        },
        {
          question: 'What is the worst-case time complexity of Merge Sort on an array of n elements?',
          options: ['O(n log n)', 'O(n^2)', 'O(n)', 'O(log n)'],
          correctIndex: 0,
          explanation: 'Merge Sort consistently divides the array in half (log n levels) and merges linearly at each level, giving O(n log n) worst-case time.',
          difficulty: 'medium',
        },
        {
          question: 'In a Binary Search Tree (BST), which traversal visits nodes in sorted ascending order?',
          options: ['In-order traversal', 'Pre-order traversal', 'Post-order traversal', 'Level-order traversal'],
          correctIndex: 0,
          explanation: 'In-order traversal visits Left -> Root -> Right, which yields keys in non-decreasing sorted order in a valid BST.',
          difficulty: 'easy',
        },
        {
          question: 'Why does Dijkstra’s shortest-path algorithm fail when a graph contains negative edge weights?',
          options: [
            'It assumes adding an edge never decreases the total path cost once a node is finalized',
            'It cannot represent directed edges',
            'It requires all vertex degrees to be even',
            'It runs only on complete binary trees',
          ],
          correctIndex: 0,
          explanation: 'Dijkstra greedily locks the shortest known distance; negative edges later in the graph can invalidate already finalized vertices.',
          difficulty: 'hard',
        },
        {
          question: 'Which data structure is best suited for implementing a priority queue with O(log n) insert and extract-min operations?',
          options: ['Binary heap', 'Singly linked list', 'Circular queue', 'Hash set'],
          correctIndex: 0,
          explanation: 'A binary heap maintains the heap property in an array-backed tree, supporting O(log n) insertion and minimum extraction.',
          difficulty: 'medium',
        },
      ],
    },
    {
      id: 'operating-systems',
      title: 'Operating Systems',
      keywords: ['operating system', 'os', 'process', 'thread', 'deadlock', 'paging', 'virtual memory', 'cpu scheduling', 'kernel', 'semaphore', 'mutex'],
      questions: [
        {
          question: 'What is the main difference between a process and a thread within the same process?',
          options: [
            'Threads share the same address space, whereas processes have isolated address spaces',
            'Processes cannot execute on multiple CPU cores, whereas threads can',
            'Threads do not have their own program counter or stack',
            'Processes are managed exclusively in user space without kernel involvement',
          ],
          correctIndex: 0,
          explanation: 'Threads inside a process share code, heap, and open files, while keeping separate stacks, registers, and program counters.',
          difficulty: 'easy',
        },
        {
          question: 'Which of the following is NOT one of the four Coffman conditions required for a deadlock?',
          options: ['Preemption', 'Mutual exclusion', 'Hold and wait', 'Circular wait'],
          correctIndex: 0,
          explanation: 'Deadlock requires Mutual Exclusion, Hold and Wait, No Preemption, and Circular Wait. Allowing preemption prevents deadlock.',
          difficulty: 'medium',
        },
        {
          question: 'What hardware component translates virtual memory addresses to physical RAM addresses using a TLB?',
          options: ['Memory Management Unit (MMU)', 'Arithmetic Logic Unit (ALU)', 'Direct Memory Access (DMA)', 'Interrupt Controller'],
          correctIndex: 0,
          explanation: 'The MMU performs virtual-to-physical address translation, accelerating lookups with the Translation Lookaside Buffer (TLB).',
          difficulty: 'medium',
        },
        {
          question: 'What occurs when a process attempts to access a virtual memory page that is not currently loaded in physical RAM?',
          options: ['Page fault', 'Cache hit', 'Bus arbitration', 'Context overflow'],
          correctIndex: 0,
          explanation: 'A page fault traps to the OS kernel so the missing page can be fetched from secondary storage into a RAM frame.',
          difficulty: 'easy',
        },
        {
          question: 'What is thrashing in virtual memory management?',
          options: [
            'Excessive paging activity that causes CPU utilization to plummet',
            'Hardware failure caused by overclocking the system bus',
            'Intentional clearing of CPU L1 cache between threads',
            'Compressing disk partitions to free swap space',
          ],
          correctIndex: 0,
          explanation: 'Thrashing happens when working sets exceed available RAM, causing the system to spend more time swapping pages than executing instructions.',
          difficulty: 'hard',
        },
        {
          question: 'Which CPU scheduling algorithm can suffer from the "convoy effect" when a long CPU-bound job arrives before short jobs?',
          options: ['First-Come, First-Served (FCFS)', 'Round Robin (RR)', 'Shortest Remaining Time First (SRTF)', 'Multilevel Feedback Queue'],
          correctIndex: 0,
          explanation: 'In non-preemptive FCFS, short jobs stuck behind a long-running process wait significantly, known as the convoy effect.',
          difficulty: 'medium',
        },
      ],
    },
    {
      id: 'web-development',
      title: 'Web Development & HTTP',
      keywords: ['web', 'html', 'css', 'javascript', 'http', 'rest', 'api', 'frontend', 'backend', 'browser', 'dom', 'react', 'node'],
      questions: [
        {
          question: 'Which HTTP status code indicates that a new resource has been successfully created on the server?',
          options: ['201 Created', '204 No Content', '304 Not Modified', '409 Conflict'],
          correctIndex: 0,
          explanation: 'HTTP 201 Created confirms that the request succeeded and led to the creation of one or more new resources.',
          difficulty: 'easy',
        },
        {
          question: 'In JavaScript, what does the event loop coordinate?',
          options: [
            'Executing queued asynchronous callbacks once the call stack is clear',
            'Compiling CSS selectors into GPU shaders',
            'Encrypting cookies before sending HTTP requests',
            'Allocating static memory for C++ addons',
          ],
          correctIndex: 0,
          explanation: 'The event loop monitors the call stack and task/microtask queues, pushing callbacks onto the stack when it becomes empty.',
          difficulty: 'medium',
        },
        {
          question: 'Which HTTP header enables a server to declare which external origins are allowed to read its responses in a browser?',
          options: ['Access-Control-Allow-Origin', 'Content-Disposition', 'Accept-Encoding', 'Cache-Control'],
          correctIndex: 0,
          explanation: 'Access-Control-Allow-Origin is the core CORS response header specifying permitted origins for cross-origin requests.',
          difficulty: 'medium',
        },
        {
          question: 'Which CSS layout system is explicitly designed for two-dimensional layouts (rows and columns simultaneously)?',
          options: ['CSS Grid', 'CSS Float', 'Inline-block', 'Position sticky'],
          correctIndex: 0,
          explanation: 'CSS Grid handles both rows and columns together, whereas Flexbox is primarily one-dimensional (row or column).',
          difficulty: 'easy',
        },
        {
          question: 'Which HTTP method is defined as both safe and idempotent in RESTful API design?',
          options: ['GET', 'POST', 'PATCH', 'CONNECT'],
          correctIndex: 0,
          explanation: 'GET retrieves representations without modifying server state (safe) and repeated identical requests produce the same state (idempotent).',
          difficulty: 'easy',
        },
        {
          question: 'What security vulnerability arises when untrusted user input is rendered as executable script in another user’s browser?',
          options: ['Cross-Site Scripting (XSS)', 'SQL Injection', 'DNS Spoofing', 'ARP Poisoning'],
          correctIndex: 0,
          explanation: 'XSS allows attackers to inject malicious JavaScript into web pages viewed by other users unless output is properly escaped/sanitized.',
          difficulty: 'medium',
        },
      ],
    },
    {
      id: 'databases-sql',
      title: 'Databases & SQL',
      keywords: ['database', 'sql', 'nosql', 'acid', 'normalization', 'index', 'join', 'transaction', 'postgres', 'mysql', 'dbms'],
      questions: [
        {
          question: 'In database transactions, what does the "Atomicity" property in ACID guarantee?',
          options: [
            'All operations in a transaction succeed together or none take effect',
            'Concurrent transactions always execute on separate CPU cores',
            'Every table has at least one foreign key constraint',
            'Data is automatically replicated across three data centers',
          ],
          correctIndex: 0,
          explanation: 'Atomicity ensures an "all-or-nothing" execution: if any step fails, the entire transaction is rolled back.',
          difficulty: 'easy',
        },
        {
          question: 'Which SQL JOIN returns all rows from the left table and matching rows from the right table (or NULL if no match)?',
          options: ['LEFT OUTER JOIN', 'INNER JOIN', 'CROSS JOIN', 'NATURAL INTERSECT'],
          correctIndex: 0,
          explanation: 'LEFT OUTER JOIN (or LEFT JOIN) preserves every row from the left table and fills unmatched right columns with NULL.',
          difficulty: 'easy',
        },
        {
          question: 'What is the primary trade-off of adding many indexes to a frequently updated database table?',
          options: [
            'Read queries speed up, but INSERT/UPDATE/DELETE operations become slower',
            'Table rows can no longer store NULL values',
            'Primary keys become optional on all columns',
            'Foreign key integrity checks are disabled automatically',
          ],
          correctIndex: 0,
          explanation: 'Indexes accelerate lookups, but every write that modifies indexed columns must also update the index structures.',
          difficulty: 'medium',
        },
        {
          question: 'Which normal form eliminates transitive dependencies of non-key attributes on the primary key?',
          options: ['Third Normal Form (3NF)', 'First Normal Form (1NF)', 'Unnormalized Form (0NF)', 'Denormalized Form'],
          correctIndex: 0,
          explanation: '3NF requires a table to be in 2NF and have no transitive functional dependencies from non-prime attributes to the primary key.',
          difficulty: 'hard',
        },
        {
          question: 'Which SQL clause filters grouped results after a GROUP BY aggregation has been computed?',
          options: ['HAVING', 'WHERE', 'ORDER BY', 'DISTINCT'],
          correctIndex: 0,
          explanation: 'WHERE filters individual rows before grouping, whereas HAVING filters aggregated groups produced by GROUP BY.',
          difficulty: 'medium',
        },
      ],
    },
    {
      id: 'physics-science',
      title: 'Physics & Chemistry Fundamentals',
      keywords: ['physics', 'chemistry', 'newton', 'thermodynamics', 'quantum', 'atom', 'electron', 'force', 'energy', 'relativity', 'gravity', 'periodic'],
      questions: [
        {
          question: 'According to Newton’s Second Law of Motion, how are net force (F), mass (m), and acceleration (a) related?',
          options: ['F = m * a', 'F = m / a', 'F = a / m', 'F = m * a^2'],
          correctIndex: 0,
          explanation: 'Newton’s Second Law states that the net force acting on an object equals its mass multiplied by its acceleration (F = ma).',
          difficulty: 'easy',
        },
        {
          question: 'Which subatomic particle determines the atomic number and chemical identity of an element?',
          options: ['Proton', 'Neutron', 'Photon', 'Positron'],
          correctIndex: 0,
          explanation: 'The number of protons in the nucleus (atomic number Z) uniquely identifies each chemical element.',
          difficulty: 'easy',
        },
        {
          question: 'What does the Second Law of Thermodynamics state about the total entropy of an isolated system?',
          options: [
            'It never decreases over time',
            'It always drops to absolute zero',
            'It remains strictly proportional to volume only',
            'It converts completely into kinetic energy',
          ],
          correctIndex: 0,
          explanation: 'In an isolated system, spontaneous processes proceed in the direction that increases (or keeps constant) total entropy.',
          difficulty: 'medium',
        },
        {
          question: 'What type of chemical bond involves the sharing of electron pairs between atoms?',
          options: ['Covalent bond', 'Ionic bond', 'Metallic lattice', 'Hydrogen bridge only'],
          correctIndex: 0,
          explanation: 'Covalent bonding occurs when atoms share one or more pairs of valence electrons to achieve stability.',
          difficulty: 'easy',
        },
        {
          question: 'In special relativity, what remains constant for all observers regardless of their uniform relative motion?',
          options: [
            'The speed of light in a vacuum',
            'The measured length of moving objects',
            'The simultaneous arrival of distant events',
            'The classical kinetic energy formula',
          ],
          correctIndex: 0,
          explanation: 'Einstein’s second postulate states that the speed of light in vacuum (c) is invariant in all inertial reference frames.',
          difficulty: 'medium',
        },
      ],
    },
    {
      id: 'world-history',
      title: 'World History & Civilizations',
      keywords: ['history', 'renaissance', 'industrial revolution', 'world war', 'empire', 'civilization', 'french revolution', 'ancient', 'cold war'],
      questions: [
        {
          question: 'Which 15th-century invention by Johannes Gutenberg dramatically accelerated the spread of knowledge in Europe?',
          options: ['Movable-type printing press', 'Steam locomotive', 'Telegraph', 'Bessemer steel converter'],
          correctIndex: 0,
          explanation: 'Gutenberg’s movable-type printing press made books affordable and fueled the Renaissance and Scientific Revolution.',
          difficulty: 'easy',
        },
        {
          question: 'Which European movement (14th–17th centuries) marked a cultural revival of classical Greek and Roman art, science, and humanism?',
          options: ['The Renaissance', 'The Bronze Age', 'Mercantilism', 'Feudalism'],
          correctIndex: 0,
          explanation: 'The Renaissance ("rebirth") began in Italy and reshaped European art, literature, and empirical inquiry.',
          difficulty: 'easy',
        },
        {
          question: 'In which country did the First Industrial Revolution begin during the late 18th century?',
          options: ['Great Britain', 'Japan', 'Brazil', 'Russia'],
          correctIndex: 0,
          explanation: 'Great Britain led the First Industrial Revolution thanks to coal/iron deposits, mechanized textiles, and steam power.',
          difficulty: 'easy',
        },
        {
          question: 'What 1789 document proclaimed that all citizens are born free and equal in rights during the French Revolution?',
          options: [
            'Declaration of the Rights of Man and of the Citizen',
            'Treaty of Westphalia',
            'Magna Carta',
            'Edict of Nantes',
          ],
          correctIndex: 0,
          explanation: 'Adopted in August 1789 by France’s National Constituent Assembly, it articulated universal civic rights and popular sovereignty.',
          difficulty: 'medium',
        },
        {
          question: 'Which economic and political rivalry between the United States and the Soviet Union lasted from roughly 1947 to 1991?',
          options: ['The Cold War', 'The Thirty Years’ War', 'The Punic Wars', 'The Congress of Vienna'],
          correctIndex: 0,
          explanation: 'The Cold War was a geopolitical struggle characterized by proxy conflicts, the space race, and nuclear deterrence without direct superpower war.',
          difficulty: 'easy',
        },
      ],
    },
  ];

  /**
   * Find the best matching curated topic pack for a topic string.
   * @param {string} topic
   * @returns {object|null}
   */
  function findMatchingTopicPack(topic) {
    const lower = String(topic || '').toLowerCase();
    if (!lower) return null;

    let bestPack = null;
    let bestScore = 0;

    for (const pack of TOPIC_PACKS) {
      let score = 0;
      for (const kw of pack.keywords) {
        const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const regex = new RegExp(`\\b${escaped}\\b`, 'i');
        if (regex.test(lower)) {
          score += kw.length > 5 ? 3 : 2;
        }
      }
      if (score > bestScore) {
        bestScore = score;
        bestPack = pack;
      }
    }

    return bestScore > 0 ? bestPack : null;
  }

  /**
   * Build structured study-skill / conceptual questions tailored to any arbitrary topic
   * so custom topics not in TOPIC_PACKS still generate >= 5 valid, educational MCQs.
   * @param {string} topic
   * @param {number} count
   * @returns {Array<object>}
   */
  function buildAdaptiveTopicQuestions(topic, count) {
    const cleanTopic = topic.trim();
    const templates = [
      {
        question: `When building foundational mastery in "${cleanTopic}", which learning strategy produces the strongest long-term retention?`,
        options: [
          'Active recall combined with spaced repetition across key concepts',
          'Passive re-reading of summaries in a single cramming session',
          'Memorizing isolated terms without checking how they connect',
          'Skipping foundational definitions and jumping straight to edge cases',
        ],
        correctIndex: 0,
        explanation: `Cognitive science shows active recall and spaced practice consistently outperform passive review when learning ${cleanTopic}.`,
      },
      {
        question: `What is the primary goal of breaking "${cleanTopic}" down into core principles and real-world examples?`,
        options: [
          'To connect abstract theory to practical problem-solving and transfer',
          'To eliminate the need for evaluating evidence or edge cases',
          'To ensure every subtopic is memorized word-for-word without context',
          'To avoid testing understanding through practice problems',
        ],
        correctIndex: 0,
        explanation: `Linking core principles to concrete examples helps you apply ${cleanTopic} accurately in unfamiliar scenarios.`,
      },
      {
        question: `While studying "${cleanTopic}", how can you most reliably verify whether you truly understand a concept rather than merely recognizing it?`,
        options: [
          'Explain the concept in your own words and solve novel practice questions',
          'Highlight every sentence in the textbook using multiple colors',
          'Read the chapter title and skim the glossary once',
          'Avoid checking your mistakes after completing practice exercises',
        ],
        correctIndex: 0,
        explanation: `Self-explanation (the Feynman technique) and unassisted practice expose hidden gaps in your understanding of ${cleanTopic}.`,
      },
      {
        question: `In a structured curriculum on "${cleanTopic}", why are prerequisites and terminology introduced before advanced applications?`,
        options: [
          'Advanced mechanisms depend on precise definitions and foundational models',
          'Terminology is purely decorative and unrelated to later topics',
          'Prerequisites are only meant for historical trivia',
          'Advanced applications never rely on earlier principles',
        ],
        correctIndex: 0,
        explanation: `Clear definitions and foundational models act as the building blocks needed to reason rigorously about ${cleanTopic}.`,
      },
      {
        question: `When encountering conflicting sources or edge cases while researching "${cleanTopic}", what is the best analytical practice?`,
        options: [
          'Compare primary definitions, check assumptions, and verify with authoritative references',
          'Accept whichever claim appears first without examining supporting reasoning',
          'Discard all existing knowledge of the topic immediately',
          'Ignore boundary conditions because they never occur in practice',
        ],
        correctIndex: 0,
        explanation: `Evaluating assumptions and cross-checking authoritative sources ensures reliable conclusions in ${cleanTopic}.`,
      },
      {
        question: `Which approach best prepares a student to answer higher-order application questions about "${cleanTopic}"?`,
        options: [
          'Comparing cause-and-effect relationships and contrasting similar concepts',
          'Relying solely on rote memorization of a single sample question',
          'Studying only the easiest definitions while skipping explanations',
          'Guessing answers quickly without reviewing feedback',
        ],
        correctIndex: 0,
        explanation: `Analyzing causes, trade-offs, and contrasts equips you to handle both conceptual and applied questions on ${cleanTopic}.`,
      },
      {
        question: `After completing a diagnostic quiz on "${cleanTopic}", what follow-up action yields the greatest score improvement?`,
        options: [
          'Review each incorrect answer’s explanation and target those weak subtopics',
          'Retake the exact same quiz immediately without reading explanations',
          'Focus exclusively on questions you already answered correctly',
          'Stop studying the subject for several months',
        ],
        correctIndex: 0,
        explanation: `Diagnostic feedback is most effective when you inspect why distractors were wrong and reinforce the underlying principle.`,
      },
    ];

    return templates.slice(0, count);
  }

  return {
    TOPIC_PACKS,
    findMatchingTopicPack,
    buildAdaptiveTopicQuestions,
  };
});
