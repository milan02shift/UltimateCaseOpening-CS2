<?php
declare(strict_types=1);

/**
 * A player action that is refused (not enough money, item gone, not on the server ...). Thrown inside Db::tx so the
 * whole action is rolled back; App answers {ok:false, error:<code>} and the page shows the English text of the code.
 */
final class Refuse extends RuntimeException
{
    public function __construct(public readonly string $why, public readonly array $info = [])
    {
        parent::__construct($why);
    }
}
