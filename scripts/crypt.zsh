# Dragon's Crypt shortcuts. Load them by adding this line to ~/.zshrc:
#
#   source ~/repos/personal/crypt-chronicle/scripts/crypt.zsh
#
# then open a new terminal. Every command works from any folder.
#
#   crypt-push "Session 10 notes"   commit everything in the vault and push it (the message is optional)
#   crypt-site-push "Fix header"    same, for the site code in crypt-chronicle
#   crypt-dm                        run the DM site at http://localhost:8080
#   crypt-players                   preview the player site at http://localhost:8090
#   crypt-status                    what's changed and not pushed yet, in both repos
#   bgit <anything>                 any git command, using the personal (TheBalahkay) SSH key
#
# Why the SSH key setting: your SSH agent offers the work key first, and GitHub then treats you
# as the work account. IdentitiesOnly makes ssh use only the personal key for these pushes.

CRYPT_VAULT=~/repos/personal/Dragons-crypt
CRYPT_SITE=~/repos/personal/crypt-chronicle
CRYPT_SSH="ssh -o IdentitiesOnly=yes -i ~/.ssh/keys/balahkay"

bgit() { GIT_SSH_COMMAND="$CRYPT_SSH" git "$@"; }

# commit every change in a repo (if there is one) and push it with the personal key
_crypt_commit_push() {
  local dir=$1 message=$2
  (
    cd "$dir" || return 1
    git add -A
    if git diff --cached --quiet; then
      echo "Nothing new to commit in ${dir:t}."
    else
      echo "Committing:"
      git diff --cached --name-status | sed 's/^/  /'
      git commit -q -m "$message" && echo "Committed: $message"
    fi
    GIT_SSH_COMMAND="$CRYPT_SSH" git push origin main
  )
}

crypt-push() { _crypt_commit_push "$CRYPT_VAULT" "${*:-Update campaign notes}"; }
crypt-site-push() { _crypt_commit_push "$CRYPT_SITE" "${*:-Update the site}"; }

crypt-dm() { (cd "$CRYPT_SITE" && npm run dm); }
crypt-players() { (cd "$CRYPT_SITE" && npm run players); }

crypt-status() {
  local dir
  for dir in "$CRYPT_VAULT" "$CRYPT_SITE"; do
    echo "== ${dir:t}"
    (cd "$dir" && git status --short --branch)
  done
}
