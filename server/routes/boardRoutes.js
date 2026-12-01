
const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/authMiddleware");

const {
  createBoard,
  getBoards,
  getBoard,
  updateBoard,
  deleteBoard,
  addMember,
  createList,
  updateList,
  deleteList,
  createCard,
  updateCard,
  deleteCard,
  moveCard,
} = require("../controllers/boardController");

router.use(protect);

router.route("/")
  .get(getBoards)
  .post(createBoard);

router.route("/:boardId")
  .get(getBoard)
  .put(updateBoard)
  .delete(deleteBoard);

router.post("/:boardId/members", addMember);

router.post("/:boardId/lists", createList);
router.put("/:boardId/lists/:listId", updateList);
router.delete("/:boardId/lists/:listId", deleteList);

router.post("/:boardId/lists/:listId/cards", createCard);
router.put("/:boardId/lists/:listId/cards/:cardId", updateCard);
router.delete("/:boardId/lists/:listId/cards/:cardId", deleteCard);

router.patch("/:boardId/cards/move", moveCard);

module.exports = router;
