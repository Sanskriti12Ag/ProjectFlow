
const Board = require("../models/Board");
const User = require("../models/User");

// Helper: find a board and check membership
const getBoardAccess = async (boardId, userId) => {
  const board = await Board.findById(boardId);

  if (!board) return { error: "Board not found", status: 404 };

  const membership = board.members.find(
    (member) => member.user.toString() === userId.toString()
  );

  if (!membership) {
    return { error: "You do not have access to this board", status: 403 };
  }

  return { board, role: membership.role };
};

// Create board
exports.createBoard = async (req, res) => {
  try {
    const { title, description } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({ message: "Board title is required" });
    }

    const board = await Board.create({
      title: title.trim(),
      description: description || "",
      owner: req.user.id,
      members: [{ user: req.user.id, role: "owner" }],
      lists: [],
    });

    res.status(201).json({ message: "Board created", board });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Unable to create board" });
  }
};

// Get all boards accessible to the logged-in user
exports.getBoards = async (req, res) => {
  try {
    const boards = await Board.find({
      "members.user": req.user.id,
    }).sort({ updatedAt: -1 });

    res.json({ boards });
  } catch (error) {
    res.status(500).json({ message: "Unable to fetch boards" });
  }
};

// Get one board
exports.getBoard = async (req, res) => {
  try {
    const result = await getBoardAccess(req.params.boardId, req.user.id);

    if (result.error) {
      return res.status(result.status).json({ message: result.error });
    }

    const board = await Board.findById(req.params.boardId)
      .populate("owner", "name email")
      .populate("members.user", "name email");

    res.json({ board });
  } catch (error) {
    res.status(500).json({ message: "Unable to fetch board" });
  }
};

// Update board details
exports.updateBoard = async (req, res) => {
  try {
    const result = await getBoardAccess(req.params.boardId, req.user.id);

    if (result.error) {
      return res.status(result.status).json({ message: result.error });
    }

    if (result.role !== "owner" && result.role !== "member") {
      return res.status(403).json({ message: "Viewers cannot edit boards" });
    }

    const { title, description } = req.body;

    if (title !== undefined) {
      if (!title.trim()) {
        return res.status(400).json({ message: "Board title cannot be empty" });
      }
      result.board.title = title.trim();
    }

    if (description !== undefined) {
      result.board.description = description;
    }

    await result.board.save();

    res.json({ message: "Board updated", board: result.board });
  } catch (error) {
    res.status(500).json({ message: "Unable to update board" });
  }
};

// Delete board (owner only)
exports.deleteBoard = async (req, res) => {
  try {
    const result = await getBoardAccess(req.params.boardId, req.user.id);

    if (result.error) {
      return res.status(result.status).json({ message: result.error });
    }

    if (result.role !== "owner") {
      return res.status(403).json({ message: "Only the owner can delete a board" });
    }

    await result.board.deleteOne();

    res.json({ message: "Board deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: "Unable to delete board" });
  }
};

// Add a member by email (owner only)
exports.addMember = async (req, res) => {
  try {
    const result = await getBoardAccess(req.params.boardId, req.user.id);

    if (result.error) {
      return res.status(result.status).json({ message: result.error });
    }

    if (result.role !== "owner") {
      return res.status(403).json({ message: "Only the owner can manage members" });
    }

    const { email, role } = req.body;
    const allowedRoles = ["member", "viewer"];

    if (!email || !allowedRoles.includes(role)) {
      return res.status(400).json({
        message: "Provide an email and a valid role: member or viewer",
      });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() });

    if (!user) {
      return res.status(404).json({ message: "User not found. Ask them to register first." });
    }

    const alreadyMember = result.board.members.some(
      (member) => member.user.toString() === user._id.toString()
    );

    if (alreadyMember) {
      return res.status(409).json({ message: "User is already a board member" });
    }

    result.board.members.push({ user: user._id, role });
    await result.board.save();

    res.status(201).json({ message: "Member added successfully" });
  } catch (error) {
    res.status(500).json({ message: "Unable to add member" });
  }
};


// Helper: check whether the user can modify a board
const getEditableBoard = async (boardId, userId) => {
  const result = await getBoardAccess(boardId, userId);

  if (result.error) return result;

  if (result.role === "viewer") {
    return { error: "Viewers cannot modify this board", status: 403 };
  }

  return result;
};

// Create a list
exports.createList = async (req, res) => {
  try {
    const result = await getEditableBoard(req.params.boardId, req.user.id);
    if (result.error) {
      return res.status(result.status).json({ message: result.error });
    }

    const { title } = req.body;
    if (!title || !title.trim()) {
      return res.status(400).json({ message: "List title is required" });
    }

    result.board.lists.push({
      title: title.trim(),
      position: result.board.lists.length,
      cards: [],
    });

    await result.board.save();
    res.status(201).json({ message: "List created", board: result.board });
  } catch (error) {
    res.status(500).json({ message: "Unable to create list" });
  }
};

// Rename a list
exports.updateList = async (req, res) => {
  try {
    const result = await getEditableBoard(req.params.boardId, req.user.id);
    if (result.error) {
      return res.status(result.status).json({ message: result.error });
    }

    const list = result.board.lists.id(req.params.listId);
    if (!list) return res.status(404).json({ message: "List not found" });

    const { title } = req.body;
    if (!title || !title.trim()) {
      return res.status(400).json({ message: "List title is required" });
    }

    list.title = title.trim();
    await result.board.save();

    res.json({ message: "List updated", board: result.board });
  } catch (error) {
    res.status(500).json({ message: "Unable to update list" });
  }
};

// Delete a list and its cards
exports.deleteList = async (req, res) => {
  try {
    const result = await getEditableBoard(req.params.boardId, req.user.id);
    if (result.error) {
      return res.status(result.status).json({ message: result.error });
    }

    const list = result.board.lists.id(req.params.listId);
    if (!list) return res.status(404).json({ message: "List not found" });

    list.deleteOne();
    await result.board.save();

    res.json({ message: "List and its cards deleted" });
  } catch (error) {
    res.status(500).json({ message: "Unable to delete list" });
  }
};

// Create a card inside a list
exports.createCard = async (req, res) => {
  try {
    const result = await getEditableBoard(req.params.boardId, req.user.id);
    if (result.error) {
      return res.status(result.status).json({ message: result.error });
    }

    const list = result.board.lists.id(req.params.listId);
    if (!list) return res.status(404).json({ message: "List not found" });

    const { title, description, dueDate } = req.body;
    if (!title || !title.trim()) {
      return res.status(400).json({ message: "Card title is required" });
    }

    list.cards.push({
      title: title.trim(),
      description: description || "",
      dueDate: dueDate || null,
      position: list.cards.length,
    });

    await result.board.save();
    res.status(201).json({ message: "Card created", board: result.board });
  } catch (error) {
    res.status(500).json({ message: "Unable to create card" });
  }
};

// Update a card
exports.updateCard = async (req, res) => {
  try {
    const result = await getEditableBoard(req.params.boardId, req.user.id);
    if (result.error) {
      return res.status(result.status).json({ message: result.error });
    }

    const list = result.board.lists.id(req.params.listId);
    if (!list) return res.status(404).json({ message: "List not found" });

    const card = list.cards.id(req.params.cardId);
    if (!card) return res.status(404).json({ message: "Card not found" });

    const { title, description, dueDate } = req.body;

    if (title !== undefined) {
      if (!title.trim()) {
        return res.status(400).json({ message: "Card title cannot be empty" });
      }
      card.title = title.trim();
    }

    if (description !== undefined) card.description = description;
    if (dueDate !== undefined) card.dueDate = dueDate || null;

    await result.board.save();
    res.json({ message: "Card updated", board: result.board });
  } catch (error) {
    res.status(500).json({ message: "Unable to update card" });
  }
};

// Delete a card
exports.deleteCard = async (req, res) => {
  try {
    const result = await getEditableBoard(req.params.boardId, req.user.id);
    if (result.error) {
      return res.status(result.status).json({ message: result.error });
    }

    const list = result.board.lists.id(req.params.listId);
    if (!list) return res.status(404).json({ message: "List not found" });

    const card = list.cards.id(req.params.cardId);
    if (!card) return res.status(404).json({ message: "Card not found" });

    card.deleteOne();
    await result.board.save();

    res.json({ message: "Card deleted" });
  } catch (error) {
    res.status(500).json({ message: "Unable to delete card" });
  }
};

// Move a card to another list or reorder it within its current list
exports.moveCard = async (req, res) => {
  try {
    const result = await getEditableBoard(req.params.boardId, req.user.id);
    if (result.error) {
      return res.status(result.status).json({ message: result.error });
    }

    const { sourceListId, targetListId, cardId, newPosition } = req.body;

    const sourceList = result.board.lists.id(sourceListId);
    const targetList = result.board.lists.id(targetListId);

    if (!sourceList || !targetList) {
      return res.status(404).json({ message: "Source or target list not found" });
    }

    const cardIndex = sourceList.cards.findIndex(
      (item) => item._id.toString() === cardId
    );

    if (cardIndex === -1) {
      return res.status(404).json({ message: "Card not found" });
    }

    if (!Number.isInteger(newPosition) || newPosition < 0) {
      return res.status(400).json({ message: "A valid newPosition is required" });
    }

    const [card] = sourceList.cards.splice(cardIndex, 1);
    const position = Math.min(newPosition, targetList.cards.length);

    targetList.cards.splice(position, 0, card);

    sourceList.cards.forEach((item, index) => {
      item.position = index;
    });

    if (sourceListId !== targetListId) {
      targetList.cards.forEach((item, index) => {
        item.position = index;
      });
    }

    await result.board.save();

    res.json({ message: "Card moved successfully", board: result.board });
  } catch (error) {
    res.status(500).json({ message: "Unable to move card" });
  }
};
